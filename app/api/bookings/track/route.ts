import { NextResponse } from "next/server";
import { selectRows } from "@/lib/supabase";
import { currentUser } from "@/lib/user-session";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const id = (searchParams.get("id") ?? "").trim();
    const phoneParam = digitsOnly(searchParams.get("phone") ?? "");

    if (!UUID_RE.test(id)) {
        return NextResponse.json({ ok: false, error: "Please provide a valid booking reference ID." }, { status: 400 });
    }

    const user = await currentUser().catch(() => null);
    if (!user && phoneParam.length < 4) {
        return NextResponse.json({ ok: false, error: "Please enter the last 4 digits of the registered phone number." }, { status: 400 });
    }

    let row: TrackingRow | undefined;
    try {
        const rows = await selectRows<TrackingRow>(
            "bookings",
            `select=id,user_id,phone,pooja_type,booking_kind,status,tracking_stage,pooja_date,time_slot,city,payment_status,created_at&id=eq.${encodeURIComponent(id)}&limit=1`
        );
        row = rows[0];
    } catch {
        // Fallback if migration columns (tracking_stage / booking_kind / time_slot / city) are not yet applied.
        try {
            const rows = await selectRows<TrackingRow>(
                "bookings",
                `select=id,user_id,phone,pooja_type,status,pooja_date,created_at&id=eq.${encodeURIComponent(id)}&limit=1`
            );
            row = rows[0];
        } catch (error) {
            console.error("booking track query failed", error);
            return NextResponse.json({ ok: false, error: "Could not look up booking." }, { status: 502 });
        }
    }

    if (!row) {
        return NextResponse.json({ ok: false, error: "Booking not found or phone digits do not match." }, { status: 404 });
    }

    const isOwner = Boolean(user?.id && row.user_id && row.user_id === user.id);
    const storedDigits = digitsOnly(row.phone);
    const phoneMatches =
        phoneParam.length >= 4 &&
        storedDigits.length >= 4 &&
        storedDigits.slice(-4) === phoneParam.slice(-4);

    if (!isOwner && !phoneMatches) {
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
            createdAt: row.created_at
        }
    });
}
