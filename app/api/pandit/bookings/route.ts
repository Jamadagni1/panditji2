import { NextResponse } from "next/server";
import { currentUser } from "@/lib/user-session";
import { insertRow, selectRows, updateRow } from "@/lib/supabase";

export const dynamic = "force-dynamic";

type PanditSummary = {
    id: string;
    city: string | null;
    approval_status: "pending" | "approved" | "rejected" | "suspended";
    active: boolean;
};

type BookingRow = {
    id: string;
    created_at: string;
    full_name: string;
    phone: string;
    pooja_type: string;
    address: string;
    pooja_date: string | null;
    lang: string;
    status: "new" | "confirmed" | "done" | "cancelled";
    tracking_stage?: string | null;
    notes?: string | null;
    pandit_id?: string | null;
    listing_id?: string | null;
    booking_kind?: "home" | "pandit" | "online_puja" | null;
    city?: string | null;
    time_slot?: string | null;
    preferred_language?: string | null;
    samagri_needed?: boolean | null;
    special_instructions?: string | null;
    devotee_name?: string | null;
    gotra?: string | null;
    sankalp_details?: string | null;
    prasad_needed?: boolean | null;
    amount_paise?: number | null;
    payment_status?: string | null;
};

type Action = "accept" | "reject" | "schedule" | "complete";

const NO_STORE = { "Cache-Control": "no-store" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ACTIONS = new Set<Action>(["accept", "reject", "schedule", "complete"]);
const COMMISSION_RATE = 0.15;

function isMissingTrackingStage(err: unknown): boolean {
    const msg = err instanceof Error ? err.message : "";
    return /tracking_stage/i.test(msg) && /42703|PGRST204|does not exist|schema cache|Could not find/i.test(msg);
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

async function getOwnPandit(userId: string): Promise<PanditSummary | null> {
    const rows = await selectRows<PanditSummary>(
        "pandits",
        `select=id,city,approval_status,active&user_id=eq.${encodeURIComponent(userId)}&limit=1`
    );
    return rows[0] ?? null;
}

function matchesCity(booking: BookingRow, panditCity: string | null): boolean {
    if (booking.booking_kind === "online_puja") return true;
    const pCity = (panditCity ?? "").trim().toLowerCase();
    if (!pCity) return false;
    const bCity = (booking.city ?? "").trim().toLowerCase();
    if (bCity) return bCity === pCity || bCity.includes(pCity) || pCity.includes(bCity);
    return (booking.address ?? "").toLowerCase().includes(pCity);
}

function computeStats(assigned: BookingRow[]) {
    let pending = 0;
    let accepted = 0;
    let scheduled = 0;
    let completed = 0;
    let cancelled = 0;
    let grossPaise = 0;

    for (const b of assigned) {
        if (b.status === "new") pending++;
        else if (b.status === "confirmed") {
            if (b.tracking_stage === "scheduled") scheduled++;
            else accepted++;
        } else if (b.status === "done") {
            completed++;
            grossPaise += Math.max(0, b.amount_paise ?? 0);
        } else if (b.status === "cancelled") cancelled++;
    }

    const commissionPaise = Math.round(grossPaise * COMMISSION_RATE);
    const netPayablePaise = grossPaise - commissionPaise;

    return {
        total: assigned.length,
        pending,
        accepted,
        scheduled,
        completed,
        cancelled,
        grossPaise,
        commissionPaise,
        netPayablePaise
    };
}

async function updateBookingWithFallback(
    bookingId: string,
    patchWithStage: Record<string, unknown>,
    patchWithoutStage: Record<string, unknown>,
    extraFilter = ""
): Promise<boolean> {
    try {
        await updateRow("bookings", bookingId, patchWithStage, extraFilter);
        return true;
    } catch (error) {
        if (!isMissingTrackingStage(error)) throw error;
        if (Object.keys(patchWithoutStage).length > 0) {
            await updateRow("bookings", bookingId, patchWithoutStage, extraFilter);
        }
        return false;
    }
}

export async function GET() {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });

    let pandit: PanditSummary | null;
    try {
        pandit = await getOwnPandit(user.id);
    } catch (error) {
        if (isMissingColumnOrTable(error)) {
            return NextResponse.json({ error: "Pandit portal migration pending." }, { status: 503, headers: NO_STORE });
        }
        console.error("pandit bookings GET pandit lookup failed", error);
        return NextResponse.json({ error: "Could not load pandit profile." }, { status: 500, headers: NO_STORE });
    }
    if (!pandit) {
        return NextResponse.json({ error: "Create your pandit profile first." }, { status: 403, headers: NO_STORE });
    }

    try {
        const assigned = await selectRows<BookingRow>(
            "bookings",
            `select=*&pandit_id=eq.${encodeURIComponent(pandit.id)}&order=created_at.desc&limit=200`
        );

        let openRequests: BookingRow[] = [];
        if (pandit.approval_status === "approved" && pandit.active) {
            try {
                const candidates = await selectRows<BookingRow>(
                    "bookings",
                    "select=*&pandit_id=is.null&status=eq.new&booking_kind=in.(pandit,online_puja)&order=created_at.desc&limit=100"
                );
                openRequests = candidates.filter((b) => matchesCity(b, pandit!.city));
            } catch (error) {
                if (!isMissingColumnOrTable(error)) throw error;
                openRequests = [];
            }
        }

        return NextResponse.json(
            { assigned, openRequests, stats: computeStats(assigned) },
            { headers: NO_STORE }
        );
    } catch (error) {
        console.error("pandit bookings GET failed", error);
        return NextResponse.json({ error: "Could not load bookings." }, { status: 500, headers: NO_STORE });
    }
}

export async function PATCH(request: Request) {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });

    let pandit: PanditSummary | null;
    try {
        pandit = await getOwnPandit(user.id);
    } catch (error) {
        if (isMissingColumnOrTable(error)) {
            return NextResponse.json({ error: "Pandit portal migration pending." }, { status: 503, headers: NO_STORE });
        }
        console.error("pandit bookings PATCH pandit lookup failed", error);
        return NextResponse.json({ error: "Could not load pandit profile." }, { status: 500, headers: NO_STORE });
    }
    if (!pandit) {
        return NextResponse.json({ error: "Create your pandit profile first." }, { status: 403, headers: NO_STORE });
    }

    let body: { bookingId?: unknown; action?: unknown };
    try {
        const parsed = await request.json();
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Invalid body");
        body = parsed as { bookingId?: unknown; action?: unknown };
    } catch {
        return NextResponse.json({ error: "Invalid JSON body." }, { status: 400, headers: NO_STORE });
    }

    const bookingId = typeof body.bookingId === "string" ? body.bookingId.trim() : "";
    const action = typeof body.action === "string" ? (body.action.trim() as Action) : ("" as Action);
    if (!UUID.test(bookingId)) {
        return NextResponse.json({ error: "Invalid bookingId." }, { status: 400, headers: NO_STORE });
    }
    if (!ACTIONS.has(action)) {
        return NextResponse.json({ error: "Invalid action." }, { status: 400, headers: NO_STORE });
    }

    let booking: BookingRow | undefined;
    try {
        const rows = await selectRows<BookingRow>(
            "bookings",
            `select=*&id=eq.${encodeURIComponent(bookingId)}&limit=1`
        );
        booking = rows[0];
    } catch (error) {
        console.error("pandit bookings PATCH booking lookup failed", error);
        return NextResponse.json({ error: "Could not load booking." }, { status: 500, headers: NO_STORE });
    }
    if (!booking) {
        return NextResponse.json({ error: "Booking not found." }, { status: 404, headers: NO_STORE });
    }

    const isAssignedToMe = booking.pandit_id === pandit.id;
    const isUnassigned = !booking.pandit_id;

    try {
        if (action === "accept") {
            if (isUnassigned) {
                if (pandit.approval_status !== "approved" || !pandit.active) {
                    return NextResponse.json({ error: "Your pandit profile must be approved before claiming bookings." }, { status: 403, headers: NO_STORE });
                }
                if (booking.booking_kind && booking.booking_kind !== "pandit" && booking.booking_kind !== "online_puja") {
                    return NextResponse.json({ error: "This booking type cannot be claimed here." }, { status: 403, headers: NO_STORE });
                }
                if (!matchesCity(booking, pandit.city)) {
                    return NextResponse.json({ error: "This booking is outside your service city." }, { status: 403, headers: NO_STORE });
                }
                if (booking.status !== "new") {
                    return NextResponse.json({ error: "Booking is no longer open." }, { status: 409, headers: NO_STORE });
                }
                await updateBookingWithFallback(
                    bookingId,
                    { pandit_id: pandit.id, status: "confirmed", tracking_stage: "accepted" },
                    { pandit_id: pandit.id, status: "confirmed" },
                    "pandit_id=is.null&status=eq.new"
                );
            } else if (isAssignedToMe) {
                if (booking.status !== "new" && booking.status !== "confirmed") {
                    return NextResponse.json({ error: "Cannot accept a completed or cancelled booking." }, { status: 409, headers: NO_STORE });
                }
                await updateBookingWithFallback(
                    bookingId,
                    { pandit_id: pandit.id, status: "confirmed", tracking_stage: "accepted" },
                    { pandit_id: pandit.id, status: "confirmed" },
                    `pandit_id=eq.${encodeURIComponent(pandit.id)}`
                );
            } else {
                return NextResponse.json({ error: "Booking is assigned to another pandit." }, { status: 403, headers: NO_STORE });
            }
        } else if (action === "reject") {
            if (!isAssignedToMe) {
                return NextResponse.json({ error: "You can only reject bookings assigned to you." }, { status: 403, headers: NO_STORE });
            }
            if (booking.status === "done" || booking.status === "cancelled") {
                return NextResponse.json({ error: "Cannot reject a completed or cancelled booking." }, { status: 409, headers: NO_STORE });
            }
            await updateBookingWithFallback(
                bookingId,
                { pandit_id: null, status: "new", tracking_stage: "requested" },
                { pandit_id: null, status: "new" },
                `pandit_id=eq.${encodeURIComponent(pandit.id)}`
            );
        } else if (action === "schedule") {
            if (!isAssignedToMe) {
                return NextResponse.json({ error: "Only the assigned pandit can schedule this booking." }, { status: 403, headers: NO_STORE });
            }
            if (booking.status === "done" || booking.status === "cancelled") {
                return NextResponse.json({ error: "Cannot schedule a completed or cancelled booking." }, { status: 409, headers: NO_STORE });
            }
            await updateBookingWithFallback(
                bookingId,
                { status: "confirmed", tracking_stage: "scheduled" },
                { status: "confirmed" },
                `pandit_id=eq.${encodeURIComponent(pandit.id)}`
            );
        } else if (action === "complete") {
            if (!isAssignedToMe) {
                return NextResponse.json({ error: "Only the assigned pandit can complete this booking." }, { status: 403, headers: NO_STORE });
            }
            if (booking.status === "cancelled") {
                return NextResponse.json({ error: "Cannot complete a cancelled booking." }, { status: 409, headers: NO_STORE });
            }
            await updateBookingWithFallback(
                bookingId,
                { status: "done", tracking_stage: "completed" },
                { status: "done" },
                `pandit_id=eq.${encodeURIComponent(pandit.id)}`
            );
        }

        const refreshed = await selectRows<BookingRow>(
            "bookings",
            `select=*&id=eq.${encodeURIComponent(bookingId)}&limit=1`
        );
        const updated = refreshed[0];
        if (action === "accept" && isUnassigned && updated?.pandit_id !== pandit.id) {
            return NextResponse.json({ error: "Booking was claimed by another pandit." }, { status: 409, headers: NO_STORE });
        }

        await logAudit({
            actor: user.email || user.id,
            action: `booking_${action}`,
            target_type: "booking",
            target_id: bookingId,
            meta: { actor_type: "pandit", pandit_id: pandit.id, status: updated?.status }
        });

        return NextResponse.json({ ok: true, booking: updated ?? null }, { headers: NO_STORE });
    } catch (error) {
        console.error("pandit bookings PATCH failed", error);
        return NextResponse.json({ error: "Could not update booking." }, { status: 500, headers: NO_STORE });
    }
}
