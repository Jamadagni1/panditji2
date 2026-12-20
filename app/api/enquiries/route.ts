import { NextResponse } from "next/server";
import { insertRowReturning } from "@/lib/supabase";
import { currentUser } from "@/lib/user-session";
import { DEFAULT_LANG, isLang } from "@/lib/i18n/config";

const text = (value: unknown, max: number): string => {
    const s = typeof value === "string" ? value.trim() : "";
    return s.length <= max ? s : "";
};

export async function POST(request: Request) {
    let body: Record<string, unknown>;
    try {
        body = Object(await request.json());
    } catch {
        return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
    }

    const full_name = text(body.fullName, 100);
    const phone = text(body.phone, 16);
    const email = text(body.email, 200);
    const topic = text(body.topic, 50) || "general";
    const message = text(body.message, 2000);
    const lang = isLang(body.lang) ? body.lang : DEFAULT_LANG;

    if (!full_name || !message) {
        return NextResponse.json({ error: "name and message are required" }, { status: 400 });
    }
    if (phone && !/^\+?[0-9 ]{10,15}$/.test(phone)) {
        return NextResponse.json({ error: "invalid phone number" }, { status: 400 });
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return NextResponse.json({ error: "invalid email address" }, { status: 400 });
    }

    const user = await currentUser().catch(() => null);

    let inserted: { id?: string } | undefined;
    try {
        inserted = await insertRowReturning<{ id?: string }>("enquiries", {
            user_id: user?.id ?? null,
            full_name,
            phone: phone || null,
            email: email || null,
            topic,
            message,
            lang,
            status: "new"
        });
    } catch (error) {
        console.error("enquiry save failed", error);
        return NextResponse.json({ error: "could not save enquiry" }, { status: 502 });
    }

    return NextResponse.json({ ok: true, id: inserted?.id ?? null }, { status: 201 });
}
