import { NextResponse } from "next/server";
import { currentUser } from "@/lib/user-session";
import { insertRow, insertRowReturning, selectRows } from "@/lib/supabase";

export const dynamic = "force-dynamic";

type ListingKind = "pandit_puja" | "online_puja";

type ListingRow = {
    id: string;
    created_at: string;
    updated_at: string;
    pandit_id: string;
    user_id: string;
    kind: ListingKind;
    title: string;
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

function isMissingColumnOrTable(err: unknown): boolean {
    const msg = err instanceof Error ? err.message : "";
    return /42P01|PGRST205|42703|PGRST204|does not exist|schema cache/i.test(msg);
}

async function logAudit(entry: Record<string, unknown>) {
    try {
        await insertRow("audit_logs", entry);
    } catch {
        // audit_logs may not be migrated yet; never break primary flow.
    }
}

export async function GET() {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });

    try {
        const listings = await selectRows<ListingRow>(
            "pandit_listings",
            `select=*&user_id=eq.${encodeURIComponent(user.id)}&order=created_at.desc`
        );
        return NextResponse.json({ listings }, { headers: NO_STORE });
    } catch (error) {
        if (isMissingColumnOrTable(error)) {
            return NextResponse.json({ error: "Pandit portal migration pending.", listings: [] }, { status: 503, headers: NO_STORE });
        }
        console.error("pandit listings GET failed", error);
        return NextResponse.json({ error: "Could not load listings." }, { status: 500, headers: NO_STORE });
    }
}

export async function POST(request: Request) {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });

    let pandit: { id: string; city: string | null } | undefined;
    try {
        const rows = await selectRows<{ id: string; city: string | null }>(
            "pandits",
            `select=id,city&user_id=eq.${encodeURIComponent(user.id)}&limit=1`
        );
        pandit = rows[0];
    } catch (error) {
        if (isMissingColumnOrTable(error)) {
            return NextResponse.json({ error: "Pandit portal migration pending." }, { status: 503, headers: NO_STORE });
        }
        console.error("pandit listings profile check failed", error);
        return NextResponse.json({ error: "Could not verify pandit profile." }, { status: 500, headers: NO_STORE });
    }
    if (!pandit) {
        return NextResponse.json({ error: "Create your pandit profile first." }, { status: 403, headers: NO_STORE });
    }

    let body: Record<string, unknown>;
    try {
        const parsed = await request.json();
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Invalid body");
        body = parsed as Record<string, unknown>;
    } catch {
        return NextResponse.json({ error: "Invalid JSON body." }, { status: 400, headers: NO_STORE });
    }

    let row: Record<string, unknown>;
    try {
        const kind = str(body.kind, 30);
        if (kind !== "pandit_puja" && kind !== "online_puja") {
            throw new Error("kind must be 'pandit_puja' or 'online_puja'.");
        }
        const title = str(body.title, 200);
        if (title.length < 2) throw new Error("title must be at least 2 characters.");
        const prasadAvailable = Boolean(body.prasadAvailable);

        row = {
            pandit_id: pandit.id,
            user_id: user.id,
            kind,
            title,
            category: str(body.category, 60),
            descr: str(body.descr, 2000),
            city: str(body.city, 100) || (pandit.city ?? ""),
            temple_slug: kind === "online_puja" ? str(body.templeSlug, 80) : "",
            duration: str(body.duration, 100),
            price_paise: parsePaise(body.pricePaise, "pricePaise"),
            languages: strList(body.languages, 20, 60),
            samagri_included: Boolean(body.samagriIncluded),
            prasad_available: prasadAvailable,
            prasad_fee_paise: prasadAvailable ? parsePaise(body.prasadFeePaise, "prasadFeePaise") : 0,
            includes: strList(body.includes, 30, 150),
            excludes: strList(body.excludes, 30, 150),
            cancellation_policy: str(body.cancellationPolicy, 1000),
            // Always require Superadmin approval before going live.
            approval_status: "pending",
            rejection_reason: null,
            active: false
        };
    } catch (error) {
        return NextResponse.json(
            { error: error instanceof Error ? error.message : "Invalid input." },
            { status: 400, headers: NO_STORE }
        );
    }

    try {
        const created = await insertRowReturning<ListingRow>("pandit_listings", row);
        if (created) {
            await logAudit({
                actor: user.email || user.id,
                action: "pandit_listing_created",
                target_type: "pandit_listing",
                target_id: created.id,
                meta: { actor_type: "pandit", kind: created.kind, title: created.title, pandit_id: pandit.id }
            });
        }
        return NextResponse.json({ ok: true, listing: created ?? null }, { status: 201, headers: NO_STORE });
    } catch (error) {
        if (isMissingColumnOrTable(error)) {
            return NextResponse.json({ error: "Pandit portal migration pending." }, { status: 503, headers: NO_STORE });
        }
        console.error("pandit listings POST failed", error);
        return NextResponse.json({ error: "Could not create listing." }, { status: 500, headers: NO_STORE });
    }
}
