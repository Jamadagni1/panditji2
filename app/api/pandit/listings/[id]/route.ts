import { NextResponse } from "next/server";
import { currentUser } from "@/lib/user-session";
import { revalidatePanditContent } from "@/lib/pandit-revalidate";
import { deleteRow, insertRow, selectRows, updateRow } from "@/lib/supabase";

export const dynamic = "force-dynamic";

type ListingRow = {
    id: string;
    pandit_id: string;
    user_id: string;
    kind: "pandit_puja" | "online_puja";
    title: string;
    category: string;
    descr: string;
    city: string;
    temple_slug: string;
    duration: string;
    price_paise: number;
    languages: string[];
    samagri_included: boolean;
    prasad_available: boolean;
    prasad_fee_paise: number;
    includes: string[];
    excludes: string[];
    cancellation_policy: string;
    approval_status: "pending" | "approved" | "rejected";
    rejection_reason: string | null;
    active: boolean;
    sort_order: number;
};

const NO_STORE = { "Cache-Control": "no-store" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_PAISE = 100_000_000;

function str(value: unknown, max: number): string {
    return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function strList(value: unknown, maxItems = 30, maxLen = 150): string[] {
    const raw = Array.isArray(value)
        ? value
        : typeof value === "string"
            ? value.split(/[,\n]/)
            : [];
    const out: string[] = [];
    for (const item of raw) {
        if (typeof item !== "string") continue;
        const clean = item.trim().slice(0, maxLen);
        if (!clean) continue;
        out.push(clean);
        if (out.length >= maxItems) break;
    }
    return out;
}

function parsePaise(raw: unknown, field: string): number {
    if (raw === undefined || raw === null || raw === "") return 0;
    const n = Number(raw);
    if (!Number.isInteger(n) || n < 0 || n > MAX_PAISE) {
        throw new Error(`${field} must be a non-negative whole number in paise.`);
    }
    return n;
}

async function logAudit(entry: Record<string, unknown>) {
    try {
        await insertRow("audit_logs", entry);
    } catch {
        // audit_logs may not be migrated yet; never break primary flow.
    }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });

    const { id } = await context.params;
    if (!UUID.test(id)) return NextResponse.json({ error: "Invalid listing id." }, { status: 400, headers: NO_STORE });

    let existing: ListingRow | undefined;
    try {
        const rows = await selectRows<ListingRow>(
            "pandit_listings",
            `select=*&id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(user.id)}&limit=1`
        );
        existing = rows[0];
    } catch (error) {
        console.error("pandit listing PATCH lookup failed", error);
        return NextResponse.json({ error: "Could not load listing." }, { status: 500, headers: NO_STORE });
    }
    if (!existing) {
        return NextResponse.json({ error: "Listing not found." }, { status: 404, headers: NO_STORE });
    }

    let body: Record<string, unknown>;
    try {
        const parsed = await request.json();
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Invalid body");
        body = parsed as Record<string, unknown>;
    } catch {
        return NextResponse.json({ error: "Invalid JSON body." }, { status: 400, headers: NO_STORE });
    }

    const patch: Record<string, unknown> = {};
    try {
        if ("kind" in body) {
            const kind = str(body.kind, 30);
            if (kind !== "pandit_puja" && kind !== "online_puja") {
                throw new Error("kind must be 'pandit_puja' or 'online_puja'.");
            }
            patch.kind = kind;
        }
        if ("title" in body) {
            const title = str(body.title, 200);
            if (title.length < 2) throw new Error("title must be at least 2 characters.");
            patch.title = title;
        }
        if ("category" in body) patch.category = str(body.category, 60);
        if ("descr" in body) patch.descr = str(body.descr, 2000);
        if ("city" in body) patch.city = str(body.city, 100);
        if ("templeSlug" in body) patch.temple_slug = str(body.templeSlug, 80);
        if ("duration" in body) patch.duration = str(body.duration, 100);
        if ("pricePaise" in body) patch.price_paise = parsePaise(body.pricePaise, "pricePaise");
        if ("languages" in body) patch.languages = strList(body.languages, 20, 60);
        if ("samagriIncluded" in body) patch.samagri_included = Boolean(body.samagriIncluded);
        if ("prasadAvailable" in body) {
            patch.prasad_available = Boolean(body.prasadAvailable);
            if (!patch.prasad_available) patch.prasad_fee_paise = 0;
        }
        if ("prasadFeePaise" in body && patch.prasad_available !== false) {
            patch.prasad_fee_paise = parsePaise(body.prasadFeePaise, "prasadFeePaise");
        }
        if ("includes" in body) patch.includes = strList(body.includes, 30, 150);
        if ("excludes" in body) patch.excludes = strList(body.excludes, 30, 150);
        if ("cancellationPolicy" in body) patch.cancellation_policy = str(body.cancellationPolicy, 1000);

        const nextKind = (patch.kind ?? existing.kind) as string;
        if (nextKind === "pandit_puja") patch.temple_slug = "";
    } catch (error) {
        return NextResponse.json(
            { error: error instanceof Error ? error.message : "Invalid input." },
            { status: 400, headers: NO_STORE }
        );
    }

    // Any edit resets approval so Superadmin re-approves before publishing live again.
    patch.approval_status = "pending";
    patch.active = false;
    patch.rejection_reason = null;

    try {
        await updateRow("pandit_listings", id, patch, `user_id=eq.${encodeURIComponent(user.id)}`);
        const updated = await selectRows<ListingRow>(
            "pandit_listings",
            `select=*&id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(user.id)}&limit=1`
        );
        await logAudit({
            actor: user.email || user.id,
            action: "pandit_listing_updated",
            target_type: "pandit_listing",
            target_id: id,
            meta: { actor_type: "pandit", fields: Object.keys(patch) }
        });
        revalidatePanditContent();
        return NextResponse.json({ ok: true, listing: updated[0] ?? null }, { headers: NO_STORE });
    } catch (error) {
        console.error("pandit listing PATCH failed", error);
        return NextResponse.json({ error: "Could not update listing." }, { status: 500, headers: NO_STORE });
    }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });

    const { id } = await context.params;
    if (!UUID.test(id)) return NextResponse.json({ error: "Invalid listing id." }, { status: 400, headers: NO_STORE });

    let existing: { id: string; title: string } | undefined;
    try {
        const rows = await selectRows<{ id: string; title: string }>(
            "pandit_listings",
            `select=id,title&id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(user.id)}&limit=1`
        );
        existing = rows[0];
    } catch (error) {
        console.error("pandit listing DELETE lookup failed", error);
        return NextResponse.json({ error: "Could not verify listing." }, { status: 500, headers: NO_STORE });
    }
    if (!existing) {
        return NextResponse.json({ error: "Listing not found." }, { status: 404, headers: NO_STORE });
    }

    try {
        await deleteRow("pandit_listings", id);
        await logAudit({
            actor: user.email || user.id,
            action: "pandit_listing_deleted",
            target_type: "pandit_listing",
            target_id: id,
            meta: { actor_type: "pandit", title: existing.title }
        });
        revalidatePanditContent();
        return NextResponse.json({ ok: true }, { headers: NO_STORE });
    } catch (error) {
        console.error("pandit listing DELETE failed", error);
        return NextResponse.json({ error: "Could not delete listing." }, { status: 500, headers: NO_STORE });
    }
}
