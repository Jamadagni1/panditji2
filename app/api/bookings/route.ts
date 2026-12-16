import { NextResponse } from "next/server";
import { insertRow } from "@/lib/supabase";
import { currentUser } from "@/lib/user-session";
import { DEFAULT_LANG, isLang } from "@/lib/i18n/config";

const text = (value: unknown, max: number) => {
    const s = typeof value === "string" ? value.trim() : "";
    return s.length <= max ? s : "";
};

const isDate = (s: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const d = new Date(`${s}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s);
};

export async function POST(request: Request) {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "login required" }, { status: 401 });

    let body: Record<string, unknown>;
    try {
        body = Object(await request.json());
    } catch {
        return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
    }

    const full_name = text(body.fullName, 100);
    const phone = text(body.phone, 16);
    const pooja_type = text(body.poojaType, 200);
    const address = text(body.address, 500);
    const date = text(body.poojaDate, 10);
    const lang = isLang(body.lang) ? body.lang : DEFAULT_LANG;

    if (!full_name || !/^\+?[0-9 ]{10,15}$/.test(phone) || !pooja_type || !address || (date && !isDate(date))) {
        return NextResponse.json({ error: "invalid booking" }, { status: 400 });
    }

    try {
        await insertRow("bookings", { full_name, phone, pooja_type, address, pooja_date: date || null, lang, user_id: user.id });
    } catch (error) {
        console.error("booking save failed", error);
        return NextResponse.json({ error: "could not save booking" }, { status: 502 });
    }
    return NextResponse.json({ ok: true }, { status: 201 });
}
