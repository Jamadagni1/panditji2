import { NextResponse } from "next/server";
import { insertRow, selectRows, updateRow } from "@/lib/supabase";
import { currentUser } from "@/lib/user-session";
import { COMMISSION_DEFAULTS } from "@/lib/marketplace-data";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type VendorRow = {
    id: string;
    user_id: string | null;
    name: string;
    phone: string;
    email: string | null;
    address: string;
    city: string;
    pincode: string;
    category: string;
    experience_years: number | null;
    languages: string[] | null;
    service_area: string;
    kyc_doc_url: string | null;
    bank_account_name: string | null;
    bank_ifsc: string | null;
    bank_account_last4: string | null;
    status: "pending" | "approved" | "rejected" | "suspended";
    rating: number | string | null;
    active: boolean;
    bio: string;
    created_at: string;
};

type VendorBookingRow = {
    id: string;
    created_at: string;
    full_name: string;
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
    pandit_id?: string | null;
};

type CommissionRow = { category: string; percent: number | string };

const text = (value: unknown, max: number): string => {
    const s = typeof value === "string" ? value.trim() : "";
    return s.length <= max ? s : "";
};

const categoryKeyFor = (vendorCategory: string): string => {
    const lower = vendorCategory.toLowerCase();
    if (lower.includes("astro")) return "astrology";
    if (lower.includes("temple")) return "online_puja";
    if (lower.includes("product") || lower.includes("samagri")) return "samagri";
    if (lower.includes("event")) return "events";
    if (lower.includes("pilgrim")) return "pilgrimage";
    if (lower.includes("teacher") || lower.includes("course")) return "courses";
    if (lower.includes("yoga")) return "yoga";
    return "pandit";
};

async function loadVendorForUser(userId: string): Promise<VendorRow | null> {
    const rows = await selectRows<VendorRow>(
        "vendors",
        `user_id=eq.${encodeURIComponent(userId)}&order=created_at.desc&limit=1`
    );
    return rows[0] ?? null;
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
                items: []
            }
        });
    }

    let bookings: VendorBookingRow[] = [];
    try {
        bookings = await selectRows<VendorBookingRow>(
            "bookings",
            `select=id,created_at,full_name,pooja_type,booking_kind,pooja_date,time_slot,city,address,status,tracking_stage,amount_paise,payment_status,pandit_id&pandit_id=eq.${encodeURIComponent(vendor.id)}&order=created_at.desc&limit=200`
        );
    } catch (error) {
        console.error("vendor bookings fetch failed", error);
    }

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

    const totalBookings = bookings.length;
    const newRequests = bookings.filter((b) => b.status === "new").length;
    const acceptedBookings = bookings.filter((b) => b.status === "confirmed").length;
    const completedBookings = bookings.filter((b) => b.status === "done").length;
    const cancelledBookings = bookings.filter((b) => b.status === "cancelled").length;

    let grossPaise = 0;
    let commissionPaise = 0;
    let settledPaise = 0;
    let pendingPayoutPaise = 0;

    const items = bookings
        .filter((b) => b.status !== "cancelled" && typeof b.amount_paise === "number" && b.amount_paise > 0)
        .map((b) => {
            const amount = b.amount_paise ?? 0;
            const fee = Math.round((amount * commissionPercent) / 100);
            const net = Math.max(0, amount - fee);
            grossPaise += amount;
            commissionPaise += fee;
            if (b.status === "done" && b.payment_status === "paid") {
                settledPaise += net;
            } else {
                pendingPayoutPaise += net;
            }
            return {
                bookingId: b.id,
                poojaType: b.pooja_type,
                poojaDate: b.pooja_date,
                grossPaise: amount,
                commissionPaise: fee,
                netPayablePaise: net,
                status: b.status,
                paymentStatus: b.payment_status ?? "unpaid"
            };
        });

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
            rating: Number(vendor.rating) || 0,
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
            items
        }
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
            patch.languages = body.languages
                .filter((item): item is string => typeof item === "string")
                .map((item) => item.trim())
                .filter((item) => item.length > 0 && item.length <= 40)
                .slice(0, 15);
        }
        if (body.experienceYears !== undefined && body.experienceYears !== null && body.experienceYears !== "") {
            const parsed = Number(body.experienceYears);
            if (!Number.isFinite(parsed) || parsed < 0 || parsed > 80) {
                return NextResponse.json({ error: "invalid experienceYears" }, { status: 400 });
            }
            patch.experience_years = Math.round(parsed);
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

    if (action === "accept_booking" || action === "reject_booking") {
        const bookingId = typeof body.bookingId === "string" ? body.bookingId.trim() : "";
        if (!UUID_RE.test(bookingId)) {
            return NextResponse.json({ error: "invalid bookingId" }, { status: 400 });
        }

        let booking: VendorBookingRow | undefined;
        try {
            const rows = await selectRows<VendorBookingRow>(
                "bookings",
                `select=id,status,tracking_stage,pandit_id&id=eq.${encodeURIComponent(bookingId)}&limit=1`
            );
            booking = rows[0];
        } catch (error) {
            console.error("vendor booking lookup failed", error);
            return NextResponse.json({ error: "could not load booking" }, { status: 502 });
        }

        if (!booking || booking.pandit_id !== vendor.id) {
            return NextResponse.json({ error: "booking not assigned to this vendor" }, { status: 404 });
        }

        if (booking.status !== "new" && booking.status !== "confirmed") {
            return NextResponse.json(
                { error: `cannot transition booking from status '${booking.status}'` },
                { status: 409 }
            );
        }

        const nextStatus = action === "accept_booking" ? "confirmed" : "cancelled";
        const nextStage = action === "accept_booking" ? "accepted" : "cancelled";

        try {
            await updateRow(
                "bookings",
                bookingId,
                { status: nextStatus, tracking_stage: nextStage },
                `pandit_id=eq.${encodeURIComponent(vendor.id)}`
            );
        } catch (error) {
            console.error("vendor booking transition failed", error);
            return NextResponse.json({ error: "could not update booking status" }, { status: 502 });
        }

        try {
            await insertRow("audit_logs", {
                actor: user.email || user.id,
                action: `vendor_${action}`,
                target_type: "booking",
                target_id: bookingId,
                meta: { vendorId: vendor.id, previousStatus: booking.status, nextStatus, nextStage }
            });
        } catch (error) {
            console.error("audit log failed", error);
        }

        return NextResponse.json({ ok: true, bookingId, status: nextStatus, trackingStage: nextStage });
    }

    return NextResponse.json({ error: "unsupported action" }, { status: 400 });
}
