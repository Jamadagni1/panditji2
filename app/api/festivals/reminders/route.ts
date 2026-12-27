import { NextResponse } from "next/server";
import { insertRow, selectRows } from "@/lib/supabase";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MOBILE = /^\+?[0-9 ]{10,15}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const text = (value: unknown, max: number): string => {
    const s = typeof value === "string" ? value.trim() : "";
    return s.length <= max ? s : "";
};

/** Opt-in for a festival reminder. Needs explicit consent and at least one valid contact. */
export async function POST(request: Request) {
    if (!rateLimit(`festival-reminder:${clientIp(request.headers)}`, 10, 60 * 60_000)) {
        return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });
    }

    let body: Record<string, unknown>;
    try {
        body = Object(await request.json());
    } catch {
        return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
    }

    const festivalId = typeof body.festivalId === "string" ? body.festivalId : "";
    const phone = text(body.phone, 20);
    const email = text(body.email, 200);

    if (!UUID.test(festivalId)) {
        return NextResponse.json({ error: "invalid festival" }, { status: 400 });
    }
    if (body.consent !== true) {
        return NextResponse.json({ error: "consent is required" }, { status: 400 });
    }
    if (!phone && !email) {
        return NextResponse.json({ error: "phone or email is required" }, { status: 400 });
    }
    if (phone && !MOBILE.test(phone)) {
        return NextResponse.json({ error: "invalid phone number" }, { status: 400 });
    }
    if (email && !EMAIL.test(email)) {
        return NextResponse.json({ error: "invalid email address" }, { status: 400 });
    }

    try {
        // Only verified festivals can be subscribed to.
        const festivals = await selectRows<{ id: string }>(
            "festivals",
            `select=id&id=eq.${festivalId}&verified=eq.true&limit=1`
        );
        if (festivals.length === 0) {
            return NextResponse.json({ error: "festival not found" }, { status: 404 });
        }
        await insertRow("festival_reminders", {
            festival_id: festivalId,
            phone: phone || null,
            email: email || null
        });
    } catch (error) {
        console.error("festival reminder save failed", error);
        return NextResponse.json({ error: "could not save reminder" }, { status: 502 });
    }

    return NextResponse.json({ ok: true }, { status: 201 });
}
