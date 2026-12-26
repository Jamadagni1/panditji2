import { NextResponse } from "next/server";
import { insertRow, selectRows, updateRow } from "@/lib/supabase";
import { currentUser } from "@/lib/user-session";
import { COMMISSION_DEFAULTS } from "@/lib/marketplace-data";
import { notify } from "@/lib/notify";
import { approvedRatingsBy } from "@/app/api/reviews/_lib/ratings";
import {
    UUID_RE,
    categoryKeyFor,
    isOwnPhotoUrl,
    loadVendorForUser,
    parseAvailability,
    stringList,
    text,
    type Availability,
    type VendorRow
} from "@/app/api/vendors/_lib/vendor";

type VendorBookingRow = {
    id: string;
    created_at: string;
    full_name: string;
    phone: string;
    pooja_type: string;
    booking_kind?: string | null;
    pooja_date: string | null;
    time_slot?: string | null;
    city?: string | null;
    address: string;
    status: string;
    tracking_stage?: string | null;
    amount_paise?: number | null;
    payment_status?: string | null;
    vendor_id?: string | null;
};

type CommissionRow = { category: string; percent: number | string };

type PayoutDbRow = {
    id: string;
    created_at: string;
    paid_at: string | null;
    amount_paise: number;
    commission_paise: number;
    booking_ids: string[] | null;
    status: string;
    reference: string | null;
};

/** Booking transitions a vendor may make. `from` is the only status the update is allowed from (enforced in the DB filter too). */
const BOOKING_ACTIONS = {
    accept_booking: {
        from: ["new"],
        status: "confirmed",
        stage: "accepted",
        audit: "vendor_accept_booking",
        subject: "Booking accepted",
        message: (ref: string, service: string, vendor: string) =>
            `Panditji Seva: your ${service} booking (ref ${ref}) was accepted by ${vendor}.`
    },
    reject_booking: {
        from: ["new", "confirmed"],
        status: "cancelled",
        stage: "cancelled",
        audit: "vendor_reject_booking",
        subject: "Booking could not be confirmed",
        message: (ref: string, service: string) =>
            `Panditji Seva: the partner could not take your ${service} booking (ref ${ref}). Our team will help you rebook.`
    },
    complete_booking: {
        from: ["confirmed"],
        status: "done",
        stage: "completed",
        audit: "vendor_complete_booking",
        subject: "Booking completed",
        message: (ref: string, service: string) =>
            `Panditji Seva: your ${service} booking (ref ${ref}) is marked completed. Thank you! You can leave a review from your account.`
    }
} as const;

type BookingAction = keyof typeof BOOKING_ACTIONS;

const isBookingAction = (value: string): value is BookingAction => value in BOOKING_ACTIONS;

const EMPTY_AVAILABILITY: Availability = { days: [], slots: [], offDates: [] };

async function commissionPercentFor(vendor: VendorRow): Promise<number> {
    const commissionKey = categoryKeyFor(vendor.category);
    let commissionPercent = COMMISSION_DEFAULTS[commissionKey] ?? 15;
    try {
        const rules = await selectRows<CommissionRow>(
            "commission_rules",
            `category=eq.${encodeURIComponent(commissionKey)}&limit=1`
        );
        if (rules[0]) {
            const parsed = Number(rules[0].percent);
            if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 100) commissionPercent = parsed;
        }
    } catch {
        // Fall back to default commission rates if table not yet migrated.
    }
    return commissionPercent;
}

export async function GET() {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "login required" }, { status: 401 });

    let vendor: VendorRow | null = null;
    try {
        vendor = await loadVendorForUser(user.id);
    } catch (error) {
        console.error("vendor fetch failed", error);
        return NextResponse.json({ error: "could not load vendor profile" }, { status: 502 });
    }

    if (!vendor) {
        return NextResponse.json({
            vendor: null,
            bookings: [],
            stats: {
                totalBookings: 0,
                newRequests: 0,
                acceptedBookings: 0,
                completedBookings: 0,
                cancelledBookings: 0
            },
            payoutSummary: {
                commissionPercent: 15,
                grossPaise: 0,
                commissionPaise: 0,
                netPayablePaise: 0,
                settledPaise: 0,
                pendingPayoutPaise: 0,
                unscheduledPaise: 0
            },
            payouts: []
        });
    }

    let bookings: VendorBookingRow[] = [];
    try {
        bookings = await selectRows<VendorBookingRow>(
            "bookings",
            `select=id,created_at,full_name,phone,pooja_type,booking_kind,pooja_date,time_slot,city,address,status,tracking_stage,amount_paise,payment_status,vendor_id&vendor_id=eq.${encodeURIComponent(vendor.id)}&order=created_at.desc&limit=200`
        );
    } catch (error) {
        console.error("vendor bookings fetch failed", error);
    }

    let payoutRows: PayoutDbRow[] = [];
    try {
        payoutRows = await selectRows<PayoutDbRow>(
            "payouts",
            `select=id,created_at,paid_at,amount_paise,commission_paise,booking_ids,status,reference&vendor_id=eq.${encodeURIComponent(vendor.id)}&order=created_at.desc&limit=200`
        );
    } catch (error) {
        console.error("vendor payouts fetch failed", error);
    }

    // Rating comes only from approved customer reviews; stored back so vendors.rating stays in step.
    let ratingSummary: { rating: number; count: number } | undefined;
    try {
        ratingSummary = (await approvedRatingsBy("vendor_id")).get(vendor.id);
        const nextRating = ratingSummary?.rating ?? 0;
        if (Math.abs((Number(vendor.rating) || 0) - nextRating) > 0.001) {
            await updateRow("vendors", vendor.id, { rating: nextRating });
        }
    } catch (error) {
        console.error("vendor rating recompute failed", error);
    }

    const commissionPercent = await commissionPercentFor(vendor);

    const totalBookings = bookings.length;
    const newRequests = bookings.filter((b) => b.status === "new").length;
    const acceptedBookings = bookings.filter((b) => b.status === "confirmed").length;
    const completedBookings = bookings.filter((b) => b.status === "done").length;
    const cancelledBookings = bookings.filter((b) => b.status === "cancelled").length;

    let grossPaise = 0;
    let commissionPaise = 0;
    let earnedNetPaise = 0;
    for (const b of bookings) {
        if (b.status === "cancelled" || typeof b.amount_paise !== "number" || b.amount_paise <= 0) continue;
        const amount = b.amount_paise;
        const fee = Math.round((amount * commissionPercent) / 100);
        grossPaise += amount;
        commissionPaise += fee;
        if (b.status === "done") earnedNetPaise += Math.max(0, amount - fee);
    }

    // Settled and pending amounts come from the payouts table, never from booking flags.
    const settledPaise = payoutRows.filter((p) => p.status === "paid").reduce((s, p) => s + Number(p.amount_paise || 0), 0);
    const pendingPayoutPaise = payoutRows.filter((p) => p.status === "pending").reduce((s, p) => s + Number(p.amount_paise || 0), 0);
    const unscheduledPaise = Math.max(0, earnedNetPaise - settledPaise - pendingPayoutPaise);

    const availability = parseAvailability(vendor.availability ?? {});

    return NextResponse.json({
        vendor: {
            id: vendor.id,
            name: vendor.name,
            phone: vendor.phone,
            email: vendor.email,
            address: vendor.address,
            city: vendor.city,
            pincode: vendor.pincode,
            category: vendor.category,
            experienceYears: vendor.experience_years,
            languages: vendor.languages ?? [],
            serviceArea: vendor.service_area,
            kycDocUrl: vendor.kyc_doc_url,
            bankAccountName: vendor.bank_account_name,
            bankIfsc: vendor.bank_ifsc,
            bankAccountLast4: vendor.bank_account_last4,
            status: vendor.status,
            rating: ratingSummary?.rating ?? 0,
            ratingCount: ratingSummary?.count ?? 0,
            photoUrl: vendor.photo_url ?? "",
            availability: typeof availability === "string" ? EMPTY_AVAILABILITY : availability,
            active: vendor.active,
            bio: vendor.bio,
            createdAt: vendor.created_at
        },
        bookings: bookings.map((b) => ({
            id: b.id,
            createdAt: b.created_at,
            customerName: b.full_name,
            poojaType: b.pooja_type,
            bookingKind: b.booking_kind ?? "home",
            poojaDate: b.pooja_date,
            timeSlot: b.time_slot ?? null,
            city: b.city ?? null,
            address: b.address,
            // Customer phone is shown only once the partner has accepted the booking.
            phone: b.status === "confirmed" || b.status === "done" ? b.phone : "",
            status: b.status,
            trackingStage: b.tracking_stage ?? "requested",
            amountPaise: b.amount_paise ?? null,
            paymentStatus: b.payment_status ?? "unpaid"
        })),
        stats: {
            totalBookings,
            newRequests,
            acceptedBookings,
            completedBookings,
            cancelledBookings
        },
        payoutSummary: {
            commissionPercent,
            grossPaise,
            commissionPaise,
            netPayablePaise: Math.max(0, grossPaise - commissionPaise),
            settledPaise,
            pendingPayoutPaise,
            unscheduledPaise
        },
        payouts: payoutRows.map((p) => ({
            id: p.id,
            createdAt: p.created_at,
            paidAt: p.paid_at,
            amountPaise: Number(p.amount_paise) || 0,
            commissionPaise: Number(p.commission_paise) || 0,
            bookingCount: p.booking_ids?.length ?? 0,
            status: p.status,
            reference: p.reference ?? ""
        }))
    });
}

export async function PATCH(request: Request) {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "login required" }, { status: 401 });

    let body: Record<string, unknown>;
    try {
        body = Object(await request.json());
    } catch {
        return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
    }

    let vendor: VendorRow | null = null;
    try {
        vendor = await loadVendorForUser(user.id);
    } catch (error) {
        console.error("vendor fetch failed", error);
        return NextResponse.json({ error: "could not load vendor" }, { status: 502 });
    }
    if (!vendor) return NextResponse.json({ error: "vendor profile not found" }, { status: 404 });

    const action = typeof body.action === "string" ? body.action.trim() : "update_profile";

    if (action === "update_profile") {
        const patch: Record<string, unknown> = {};
        if (typeof body.bio === "string") patch.bio = text(body.bio, 2000);
        if (typeof body.serviceArea === "string") patch.service_area = text(body.serviceArea, 300);
        if (typeof body.address === "string") {
            const addr = text(body.address, 500);
            if (addr) patch.address = addr;
        }
        if (typeof body.city === "string") {
            const city = text(body.city, 100);
            if (city) patch.city = city;
        }
        if (typeof body.pincode === "string") {
            const pin = text(body.pincode, 12);
            if (pin) patch.pincode = pin;
        }
        if (Array.isArray(body.languages)) {
            patch.languages = stringList(body.languages, 15, 40);
        }
        if (body.experienceYears !== undefined && body.experienceYears !== null && body.experienceYears !== "") {
            const parsed = Number(body.experienceYears);
            if (!Number.isFinite(parsed) || parsed < 0 || parsed > 80) {
                return NextResponse.json({ error: "invalid experienceYears" }, { status: 400 });
            }
            patch.experience_years = Math.round(parsed);
        }
        if (body.photoUrl !== undefined) {
            const url = typeof body.photoUrl === "string" ? body.photoUrl.trim() : "";
            if (url === "") patch.photo_url = null;
            else if (isOwnPhotoUrl(url, user.id)) patch.photo_url = url;
            else return NextResponse.json({ error: "invalid photoUrl" }, { status: 400 });
        }

        if (Object.keys(patch).length === 0) {
            return NextResponse.json({ error: "no valid fields to update" }, { status: 400 });
        }

        try {
            await updateRow("vendors", vendor.id, patch, `user_id=eq.${encodeURIComponent(user.id)}`);
        } catch (error) {
            console.error("vendor profile update failed", error);
            return NextResponse.json({ error: "could not update profile" }, { status: 502 });
        }

        try {
            await insertRow("audit_logs", {
                actor: user.email || user.id,
                action: "vendor_profile_updated",
                target_type: "vendor",
                target_id: vendor.id,
                meta: { fields: Object.keys(patch) }
            });
        } catch (error) {
            console.error("audit log failed", error);
        }

        return NextResponse.json({ ok: true });
    }

    if (action === "update_availability") {
        const availability = parseAvailability(body.availability);
        if (typeof availability === "string") {
            return NextResponse.json({ error: `invalid availability: ${availability}` }, { status: 400 });
        }
        try {
            await updateRow("vendors", vendor.id, { availability }, `user_id=eq.${encodeURIComponent(user.id)}`);
        } catch (error) {
            console.error("vendor availability update failed", error);
            return NextResponse.json({ error: "could not save availability" }, { status: 502 });
        }
        return NextResponse.json({ ok: true, availability });
    }

    if (isBookingAction(action)) {
        // Only an approved partner may act on bookings. Pending, rejected or suspended partners are refused.
        if (vendor.status !== "approved") {
            return NextResponse.json(
                { error: "Your partner profile must be approved before you can manage bookings." },
                { status: 403 }
            );
        }

        const spec = BOOKING_ACTIONS[action];
        const bookingId = typeof body.bookingId === "string" ? body.bookingId.trim() : "";
        if (!UUID_RE.test(bookingId)) {
            return NextResponse.json({ error: "invalid bookingId" }, { status: 400 });
        }

        let booking: VendorBookingRow | undefined;
        try {
            const rows = await selectRows<VendorBookingRow>(
                "bookings",
                `select=id,status,tracking_stage,vendor_id,phone,pooja_type&id=eq.${encodeURIComponent(bookingId)}&limit=1`
            );
            booking = rows[0];
        } catch (error) {
            console.error("vendor booking lookup failed", error);
            return NextResponse.json({ error: "could not load booking" }, { status: 502 });
        }

        if (!booking || booking.vendor_id !== vendor.id) {
            return NextResponse.json({ error: "booking not assigned to this vendor" }, { status: 404 });
        }

        if (!(spec.from as readonly string[]).includes(booking.status)) {
            return NextResponse.json(
                { error: `cannot ${action.replace("_booking", "")} a booking with status '${booking.status}'` },
                { status: 409 }
            );
        }

        // The status filter in the update keeps a concurrent cancel/complete from being overwritten.
        const statusFilter = `status=in.(${spec.from.join(",")})`;
        try {
            await updateRow(
                "bookings",
                bookingId,
                { status: spec.status, tracking_stage: spec.stage },
                `vendor_id=eq.${encodeURIComponent(vendor.id)}&${statusFilter}`
            );
        } catch (error) {
            console.error("vendor booking transition failed", error);
            return NextResponse.json({ error: "could not update booking status" }, { status: 502 });
        }

        const ref = bookingId.slice(0, 8);
        const service = text(booking.pooja_type, 200) || "service";
        const message =
            action === "accept_booking"
                ? BOOKING_ACTIONS.accept_booking.message(ref, service, vendor.name)
                : BOOKING_ACTIONS[action].message(ref, service);
        await notify({ phone: booking.phone, subject: spec.subject, message });

        try {
            await insertRow("audit_logs", {
                actor: user.email || user.id,
                action: spec.audit,
                target_type: "booking",
                target_id: bookingId,
                meta: { vendorId: vendor.id, previousStatus: booking.status, nextStatus: spec.status, nextStage: spec.stage }
            });
        } catch (error) {
            console.error("audit log failed", error);
        }

        return NextResponse.json({ ok: true, bookingId, status: spec.status, trackingStage: spec.stage });
    }

    return NextResponse.json({ error: "unsupported action" }, { status: 400 });
}
