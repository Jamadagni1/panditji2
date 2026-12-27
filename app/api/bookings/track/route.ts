import { NextResponse } from "next/server";
import { selectRows } from "@/lib/supabase";
import { currentUser } from "@/lib/user-session";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const REFERENCE_RE = /^PS-[2-9A-HJ-NP-Z]{8}$/;

type TrackingRow = {
    id: string;
    user_id: string | null;
    phone: string;
    pooja_type: string;
    booking_kind?: string | null;
    status: string;
    tracking_stage?: string | null;
    pooja_date: string | null;
    time_slot?: string | null;
    city?: string | null;
    payment_status?: string | null;
    video_link?: string | null;
    reference?: string | null;
    created_at: string;
};

type OrderRow = {
    id: string;
    user_id: string | null;
    phone: string;
    city?: string | null;
    status: string;
    payment_status?: string | null;
    created_at: string;
};

const digitsOnly = (value: string): string => value.replace(/\D/g, "");

const deriveTrackingStage = (row: TrackingRow): string => {
    if (row.tracking_stage) return row.tracking_stage;
    switch (row.status) {
        case "cancelled":
            return "cancelled";
        case "done":
            return "completed";
        case "confirmed":
            return "accepted";
        default:
            return "requested";
    }
};

// Samagri orders use the same stage names as bookings so the tracking page can render both.
const ORDER_STAGE: Record<string, string> = {
    requested: "requested",
    confirmed: "accepted",
    processing: "scheduled",
    shipped: "scheduled",
    delivered: "completed",
    cancelled: "cancelled"
};

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    // `id` takes a booking or order UUID, or a booking reference such as PS-ABCD2345.
    const raw = (searchParams.get("id") ?? "").trim();
    const id = raw.toUpperCase().startsWith("PS-") ? raw.toUpperCase() : raw;
    const phoneParam = digitsOnly(searchParams.get("phone") ?? "");

    const byReference = REFERENCE_RE.test(id);
    if (!UUID_RE.test(id) && !byReference) {
        return NextResponse.json({ ok: false, error: "Please provide a valid booking reference ID." }, { status: 400 });
    }

    const user = await currentUser().catch(() => null);
    if (!user && phoneParam.length < 4) {
        return NextResponse.json({ ok: false, error: "Please enter the last 4 digits of the registered phone number." }, { status: 400 });
    }

    const filter = byReference ? `reference=eq.${id}` : `id=eq.${encodeURIComponent(id)}`;
    let row: TrackingRow | undefined;
    try {
        const rows = await selectRows<TrackingRow>(
            "bookings",
            `select=id,user_id,phone,pooja_type,booking_kind,status,tracking_stage,pooja_date,time_slot,city,payment_status,video_link,reference,created_at&${filter}&limit=1`
        );
        row = rows[0];
    } catch {
        // Fallback if migration columns (tracking_stage / booking_kind / time_slot / city / video_link) are not yet applied.
        if (!byReference) {
            try {
                const rows = await selectRows<TrackingRow>(
                    "bookings",
                    `select=id,user_id,phone,pooja_type,status,pooja_date,created_at&${filter}&limit=1`
                );
                row = rows[0];
            } catch (error) {
                console.error("booking track query failed", error);
                return NextResponse.json({ ok: false, error: "Could not look up booking." }, { status: 502 });
            }
        }
    }

    if (row) {
        const isOwner = Boolean(user?.id && row.user_id && row.user_id === user.id);
        if (!isOwner && !phoneMatches(row.phone, phoneParam)) {
            return NextResponse.json({ ok: false, error: "Booking not found or phone digits do not match." }, { status: 404 });
        }
        // Return non-PII tracking payload only (no full name, phone, or street address).
        return NextResponse.json({
            ok: true,
            booking: {
                id: row.id,
                poojaType: row.pooja_type,
                bookingKind: row.booking_kind ?? "home",
                status: row.status,
                trackingStage: deriveTrackingStage(row),
                poojaDate: row.pooja_date,
                timeSlot: row.time_slot ?? null,
                city: row.city ?? null,
                paymentStatus: row.payment_status ?? "unpaid",
                videoLink: row.video_link ?? null,
                reference: row.reference ?? null,
                createdAt: row.created_at
            }
        });
    }

    // Not a booking: try a samagri order with the same id and phone check.
    if (!byReference) {
        let order: OrderRow | undefined;
        try {
            [order] = await selectRows<OrderRow>(
                "orders",
                `select=id,user_id,phone,city,status,payment_status,created_at&id=eq.${encodeURIComponent(id)}&limit=1`
            );
        } catch (error) {
            console.error("order track query failed", error);
            return NextResponse.json({ ok: false, error: "Could not look up booking." }, { status: 502 });
        }
        if (order) {
            const isOwner = Boolean(user?.id && order.user_id && order.user_id === user.id);
            if (!isOwner && !phoneMatches(order.phone, phoneParam)) {
                return NextResponse.json({ ok: false, error: "Booking not found or phone digits do not match." }, { status: 404 });
            }
            return NextResponse.json({
                ok: true,
                booking: {
                    id: order.id,
                    poojaType: "Samagri order",
                    bookingKind: "samagri",
                    status: order.status,
                    trackingStage: ORDER_STAGE[order.status] ?? "requested",
                    poojaDate: null,
                    timeSlot: null,
                    city: order.city ?? null,
                    paymentStatus: order.payment_status ?? "unpaid",
                    videoLink: null,
                    createdAt: order.created_at
                }
            });
        }
    }

    return NextResponse.json({ ok: false, error: "Booking not found or phone digits do not match." }, { status: 404 });
}

function phoneMatches(storedPhone: string, phoneParam: string): boolean {
    const storedDigits = digitsOnly(storedPhone);
    return phoneParam.length >= 4 && storedDigits.length >= 4 && storedDigits.slice(-4) === phoneParam.slice(-4);
}
