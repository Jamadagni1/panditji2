import { NextResponse } from "next/server";
import { insertRowReturning, selectRows } from "@/lib/supabase";
import { currentUser } from "@/lib/user-session";
import { DEFAULT_LANG, isLang } from "@/lib/i18n/config";
import { dbPrice, MAX_ITEM_PRICE_PAISE, resolveCatalogPrice, UUID_RE } from "@/app/api/orders/catalog-price";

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

    // Client amount is an estimate only; it is stored but never marked verified or payable.
    let estimatePaise: number | undefined;
    if (body.amountPaise !== undefined && body.amountPaise !== null) {
        if (
            typeof body.amountPaise !== "number" ||
            !Number.isInteger(body.amountPaise) ||
            body.amountPaise < 0 ||
            body.amountPaise > MAX_AMOUNT_PAISE
        ) {
            return NextResponse.json({ error: "invalid amountPaise" }, { status: 400 });
        }
        estimatePaise = body.amountPaise;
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

    // Foreign keys are set only when the id is a real UUID (fallback catalogue ids are not).
    const panditId = asUuid(body.panditId);
    const templeId = asUuid(body.templeId);
    const onlinePujaId = asUuid(body.onlinePujaId);
    const listingId = asUuid(body.listingId);
    if (panditId) payload.pandit_id = panditId;
    if (templeId) payload.temple_id = templeId;
    if (onlinePujaId) payload.online_puja_id = onlinePujaId;
    if (listingId) payload.listing_id = listingId;

    // Server-side price: the first catalogue item the client names that resolves wins.
    let verifiedPaise: number | undefined;
    const serviceId = text(body.serviceId, 120);
    if (serviceId) {
        const price = await resolveCatalogPrice(serviceId);
        if (price === undefined) return NextResponse.json({ error: "invalid serviceId" }, { status: 400 });
        verifiedPaise = price;
        const serviceUuid = asUuid(serviceId);
        if (serviceUuid) {
            payload.service_id = serviceUuid;
            try {
                const [service] = await selectRows<{ vendor_id: string | null }>("service_catalog", `select=vendor_id&id=eq.${serviceUuid}&limit=1`);
                if (service?.vendor_id) payload.vendor_id = service.vendor_id;
            } catch (error) {
                console.error("service vendor lookup failed", error);
            }
        }
    }

    const courseId = asUuid(body.courseId);
    if (body.courseId !== undefined && body.courseId !== null && body.courseId !== "" && !courseId) {
        return NextResponse.json({ error: "invalid courseId" }, { status: 400 });
    }
    if (courseId) {
        const price = await dbPrice("courses", courseId);
        if (price === undefined) return NextResponse.json({ error: "invalid courseId" }, { status: 400 });
        verifiedPaise ??= price;
        payload.course_id = courseId;
    }

    if (onlinePujaId) verifiedPaise ??= await dbPrice("online_puja_packages", onlinePujaId);
    if (listingId) verifiedPaise ??= await dbPrice("pandit_listings", listingId);

    if (verifiedPaise !== undefined && verifiedPaise <= MAX_ITEM_PRICE_PAISE) {
        payload.amount_paise = verifiedPaise;
        payload.price_verified = true;
    } else if (estimatePaise !== undefined) {
        payload.amount_paise = estimatePaise;
    }

    // Never allow clients to mark a booking as paid; payment_status stays 'unpaid' until the payment flow confirms it.
    let inserted: { id?: string } | undefined;
    try {
        inserted = await insertRowReturning<{ id?: string }>("bookings", payload);
    } catch (error) {
        console.error("booking save failed", error);
        return NextResponse.json({ error: "could not save booking" }, { status: 502 });
    }
    return NextResponse.json({ ok: true, id: inserted?.id ?? null }, { status: 201 });
}
