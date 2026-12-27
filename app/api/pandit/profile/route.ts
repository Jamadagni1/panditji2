import { NextResponse } from "next/server";
import { currentUser } from "@/lib/user-session";
import { revalidatePanditContent } from "@/lib/pandit-revalidate";
import { insertRow, insertRowReturning, selectRows, updateRow } from "@/lib/supabase";

export const dynamic = "force-dynamic";

type PanditRow = {
    id: string;
    created_at: string;
    updated_at: string;
    user_id: string | null;
    name: string;
    phone: string | null;
    email: string | null;
    city: string | null;
    languages: string[];
    specialties: string[];
    experience_years: number | null;
    photo_url: string | null;
    bio: string | null;
    available_slots: string[];
    upi_id: string | null;
    rating?: string;
    approval_status: "pending" | "approved" | "rejected" | "suspended";
    rejection_reason: string | null;
    active: boolean;
    sort_order: number;
};

const NO_STORE = { "Cache-Control": "no-store" };

function str(value: unknown, max: number): string {
    return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function strList(value: unknown, maxItems = 30, maxLen = 80): string[] {
    const raw = Array.isArray(value)
        ? value
        : typeof value === "string"
            ? value.split(",")
            : [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of raw) {
        if (typeof item !== "string") continue;
        const clean = item.trim().slice(0, maxLen);
        if (!clean || seen.has(clean.toLowerCase())) continue;
        seen.add(clean.toLowerCase());
        out.push(clean);
        if (out.length >= maxItems) break;
    }
    return out;
}

function validPhotoUrl(raw: unknown): string | null {
    if (raw === null || raw === undefined || raw === "") return null;
    const url = str(raw, 500);
    if (!url) return null;
    if (/^(https?:\/\/\S+|\/[\w./?=&%-]+)$/i.test(url)) return url;
    throw new Error("Invalid photoUrl.");
}

function normalizePhone(raw: unknown): string {
    const cleaned = str(raw, 20).replace(/[^\d+]/g, "");
    const digits = cleaned.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) {
        throw new Error("Phone must have 10 to 15 digits.");
    }
    return cleaned.slice(0, 16);
}

function parseExperience(raw: unknown): number | null {
    if (raw === null || raw === undefined || raw === "") return null;
    const n = Number(raw);
    if (!Number.isInteger(n) || n < 0 || n > 80) {
        throw new Error("experienceYears must be a whole number between 0 and 80.");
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

function isMissingColumnOrTable(err: unknown): boolean {
    const msg = err instanceof Error ? err.message : "";
    return /42P01|PGRST205|42703|PGRST204|does not exist|schema cache/i.test(msg);
}

export async function GET() {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });

    try {
        const rows = await selectRows<PanditRow>(
            "pandits",
            `select=*&user_id=eq.${encodeURIComponent(user.id)}&limit=1`
        );
        return NextResponse.json({ pandit: rows[0] ?? null }, { headers: NO_STORE });
    } catch (error) {
        if (isMissingColumnOrTable(error)) {
            return NextResponse.json({ error: "Pandit portal migration pending." }, { status: 503, headers: NO_STORE });
        }
        console.error("pandit profile GET failed", error);
        return NextResponse.json({ error: "Could not load pandit profile." }, { status: 500, headers: NO_STORE });
    }
}

export async function POST(request: Request) {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });

    let body: Record<string, unknown>;
    try {
        const parsed = await request.json();
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Invalid body");
        body = parsed as Record<string, unknown>;
    } catch {
        return NextResponse.json({ error: "Invalid JSON body." }, { status: 400, headers: NO_STORE });
    }

    try {
        const existing = await selectRows<{ id: string }>(
            "pandits",
            `select=id&user_id=eq.${encodeURIComponent(user.id)}&limit=1`
        );
        if (existing[0]) {
            return NextResponse.json({ error: "Pandit profile already exists." }, { status: 409, headers: NO_STORE });
        }
    } catch (error) {
        if (isMissingColumnOrTable(error)) {
            return NextResponse.json({ error: "Pandit portal migration pending." }, { status: 503, headers: NO_STORE });
        }
        console.error("pandit profile lookup failed", error);
        return NextResponse.json({ error: "Could not check existing profile." }, { status: 500, headers: NO_STORE });
    }

    let payload: Record<string, unknown>;
    try {
        const name = str(body.name, 100);
        if (!name) throw new Error("name is required.");
        const phone = normalizePhone(body.phone ?? user.phone);
        const rawEmail = str(body.email ?? user.email, 200);
        if (rawEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) throw new Error("Invalid email.");
        const city = str(body.city, 100);
        if (!city) throw new Error("city is required.");

        payload = {
            user_id: user.id,
            name,
            phone,
            email: rawEmail || null,
            city,
            languages: strList(body.languages),
            specialties: strList(body.specialties),
            experience_years: parseExperience(body.experienceYears),
            bio: str(body.bio, 2000) || null,
            available_slots: strList(body.availableSlots, 20, 60),
            photo_url: validPhotoUrl(body.photoUrl),
            upi_id: str(body.upiId, 100) || null,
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
        const created = await insertRowReturning<PanditRow>("pandits", payload);
        if (created) {
            await logAudit({
                actor: user.email || user.id,
                action: "pandit_profile_created",
                target_type: "pandit",
                target_id: created.id,
                meta: { actor_type: "pandit", name: created.name, city: created.city }
            });
        }
        return NextResponse.json({ ok: true, pandit: created ?? null }, { status: 201, headers: NO_STORE });
    } catch (error) {
        const msg = error instanceof Error ? error.message : "";
        if (/23505|duplicate key/i.test(msg)) {
            return NextResponse.json({ error: "Pandit profile already exists." }, { status: 409, headers: NO_STORE });
        }
        if (isMissingColumnOrTable(error)) {
            return NextResponse.json({ error: "Pandit portal migration pending." }, { status: 503, headers: NO_STORE });
        }
        console.error("pandit profile POST failed", error);
        return NextResponse.json({ error: "Could not create pandit profile." }, { status: 500, headers: NO_STORE });
    }
}

export async function PATCH(request: Request) {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });

    let body: Record<string, unknown>;
    try {
        const parsed = await request.json();
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Invalid body");
        body = parsed as Record<string, unknown>;
    } catch {
        return NextResponse.json({ error: "Invalid JSON body." }, { status: 400, headers: NO_STORE });
    }

    let existing: PanditRow | undefined;
    try {
        const rows = await selectRows<PanditRow>(
            "pandits",
            `select=*&user_id=eq.${encodeURIComponent(user.id)}&limit=1`
        );
        existing = rows[0];
    } catch (error) {
        if (isMissingColumnOrTable(error)) {
            return NextResponse.json({ error: "Pandit portal migration pending." }, { status: 503, headers: NO_STORE });
        }
        console.error("pandit profile PATCH lookup failed", error);
        return NextResponse.json({ error: "Could not load pandit profile." }, { status: 500, headers: NO_STORE });
    }
    if (!existing) {
        return NextResponse.json({ error: "Pandit profile not found." }, { status: 404, headers: NO_STORE });
    }

    // Never allow users to modify approval_status, active, rejection_reason, user_id, id, or rating.
    const patch: Record<string, unknown> = {};
    try {
        if ("name" in body) {
            const name = str(body.name, 100);
            if (!name) throw new Error("name cannot be empty.");
            patch.name = name;
        }
        if ("phone" in body) patch.phone = normalizePhone(body.phone);
        if ("city" in body) {
            const city = str(body.city, 100);
            if (!city) throw new Error("city cannot be empty.");
            patch.city = city;
        }
        if ("languages" in body) patch.languages = strList(body.languages);
        if ("specialties" in body) patch.specialties = strList(body.specialties);
        if ("experienceYears" in body || "experience_years" in body) {
            patch.experience_years = parseExperience(body.experienceYears ?? body.experience_years);
        }
        if ("bio" in body) patch.bio = str(body.bio, 2000) || null;
        if ("availableSlots" in body || "available_slots" in body) {
            patch.available_slots = strList(body.availableSlots ?? body.available_slots, 20, 60);
        }
        if ("photoUrl" in body || "photo_url" in body) {
            patch.photo_url = validPhotoUrl(body.photoUrl ?? body.photo_url);
        }
        if ("upiId" in body || "upi_id" in body) {
            patch.upi_id = str(body.upiId ?? body.upi_id, 100) || null;
        }
    } catch (error) {
        return NextResponse.json(
            { error: error instanceof Error ? error.message : "Invalid input." },
            { status: 400, headers: NO_STORE }
        );
    }

    if (Object.keys(patch).length === 0) {
        return NextResponse.json({ ok: true, pandit: existing }, { headers: NO_STORE });
    }

    // An approved profile goes back to Superadmin review, so an edit never shows publicly before approval.
    if (existing.approval_status === "approved") {
        patch.approval_status = "pending";
        patch.active = false;
        patch.rejection_reason = null;
    }

    try {
        await updateRow("pandits", existing.id, patch, `user_id=eq.${encodeURIComponent(user.id)}`);
        const updated = await selectRows<PanditRow>(
            "pandits",
            `select=*&id=eq.${encodeURIComponent(existing.id)}&user_id=eq.${encodeURIComponent(user.id)}&limit=1`
        );
        await logAudit({
            actor: user.email || user.id,
            action: "pandit_profile_updated",
            target_type: "pandit",
            target_id: existing.id,
            meta: { actor_type: "pandit", fields: Object.keys(patch) }
        });
        revalidatePanditContent();
        return NextResponse.json({ ok: true, pandit: updated[0] ?? existing }, { headers: NO_STORE });
    } catch (error) {
        console.error("pandit profile PATCH failed", error);
        return NextResponse.json({ error: "Could not update pandit profile." }, { status: 500, headers: NO_STORE });
    }
}
