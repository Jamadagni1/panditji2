import { NextResponse } from "next/server";
import { insertRowReturning } from "@/lib/supabase";
import { currentUser } from "@/lib/user-session";
import { DEFAULT_LANG, isLang } from "@/lib/i18n/config";

type BookingKind =
    | "home"
    | "pandit"
    | "online_puja"
    | "kundli"
    | "event"
    | "pilgrimage"
    | "astrology"
    | "course"
    | "yoga";

const BOOKING_KINDS = new Set<BookingKind>([
    "home",
    "pandit",
    "online_puja",
    "kundli",
    "event",
    "pilgrimage",
    "astrology",
    "course",
    "yoga"
]);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_AMOUNT_PAISE = 100_000_000;

const text = (value: unknown, max: number) => {
    const s = typeof value === "string" ? value.trim() : "";
    return s.length <= max ? s : "";
};

const isDate = (s: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const d = new Date(`${s}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s);
};

const asUuid = (value: unknown): string | undefined =>
    typeof value === "string" && UUID_RE.test(value.trim()) ? value.trim() : undefined;

export async function POST(request: Request) {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "login required" }, { status: 401 });

    let body: Record<string, unknown>;
    try {
        body = Object(await request.json());
    } catch {
        return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
    }

    const rawKind = body.bookingKind;
    let bookingKind: BookingKind = "home";
    if (rawKind !== undefined && rawKind !== null && rawKind !== "") {
        if (typeof rawKind !== "string" || !BOOKING_KINDS.has(rawKind as BookingKind)) {
            return NextResponse.json({ error: "invalid bookingKind" }, { status: 400 });
        }
        bookingKind = rawKind as BookingKind;
    }

    const full_name = text(body.fullName, 100);
    const phone = text(body.phone, 16);
    const pooja_type = text(body.poojaType, 200);
    const rawAddress = text(body.address, 500);
    const address = bookingKind === "online_puja" && !rawAddress ? "Online / Temple Puja" : rawAddress;
    const date = text(body.poojaDate, 10);
    const lang = isLang(body.lang) ? body.lang : DEFAULT_LANG;

    if (!full_name || !/^\+?[0-9 ]{10,15}$/.test(phone) || !pooja_type || !address || (date && !isDate(date))) {
        return NextResponse.json({ error: "invalid booking" }, { status: 400 });
    }

    let amountPaise: number | undefined;
    if (body.amountPaise !== undefined && body.amountPaise !== null) {
        if (
            typeof body.amountPaise !== "number" ||
            !Number.isInteger(body.amountPaise) ||
            body.amountPaise < 0 ||
            body.amountPaise > MAX_AMOUNT_PAISE
        ) {
            return NextResponse.json({ error: "invalid amountPaise" }, { status: 400 });
        }
        amountPaise = body.amountPaise;
    }

    const payload: Record<string, unknown> = {
        full_name,
        phone,
        pooja_type,
        address,
        pooja_date: date || null,
        lang,
        user_id: user.id
    };

    if (rawKind !== undefined && rawKind !== null && rawKind !== "") {
        payload.booking_kind = bookingKind;
    }

    const city = text(body.city, 100);
    const timeSlot = text(body.timeSlot, 60);
    const preferredLanguage = text(body.preferredLanguage, 60);
    const specialInstructions = text(body.specialInstructions, 1000);
    const devoteeName = text(body.devoteeName, 150);
    const gotra = text(body.gotra, 100);
    const sankalpDetails = text(body.sankalpDetails, 1000);

    if (city) payload.city = city;
    if (timeSlot) payload.time_slot = timeSlot;
    if (preferredLanguage) payload.preferred_language = preferredLanguage;
    if (typeof body.samagriNeeded === "boolean") payload.samagri_needed = body.samagriNeeded;
    if (specialInstructions) payload.special_instructions = specialInstructions;
    if (devoteeName) payload.devotee_name = devoteeName;
    if (gotra) payload.gotra = gotra;
    if (sankalpDetails) payload.sankalp_details = sankalpDetails;
    if (typeof body.prasadNeeded === "boolean") payload.prasad_needed = body.prasadNeeded;
    if (amountPaise !== undefined) payload.amount_paise = amountPaise;

    // Only include foreign keys when they are real UUIDs (skip non-UUID fallback ids).
    const panditId = asUuid(body.panditId);
    const templeId = asUuid(body.templeId);
    const onlinePujaId = asUuid(body.onlinePujaId);
    const listingId = asUuid(body.listingId);
    if (panditId) payload.pandit_id = panditId;
    if (templeId) payload.temple_id = templeId;
    if (onlinePujaId) payload.online_puja_id = onlinePujaId;
    if (listingId) payload.listing_id = listingId;

    // Never allow clients to mark a booking as paid; always leave payment_status as 'unpaid'.
    let inserted: { id?: string } | undefined;
    try {
        inserted = await insertRowReturning<{ id?: string }>("bookings", payload);
    } catch (error) {
        console.error("booking save failed", error);
        return NextResponse.json({ error: "could not save booking" }, { status: 502 });
    }
    return NextResponse.json({ ok: true, id: inserted?.id ?? null }, { status: 201 });
}
