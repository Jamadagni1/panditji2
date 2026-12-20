"use client";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "@/components/LocalLink";
import SubNavbar from "@/components/SubNavbar";
import { useLang } from "@/lib/lang";
import { Lang, localeOf } from "@/lib/i18n/config";
import { useSiteConfig } from "@/lib/site-config";
import { PREFERRED_LANGUAGES } from "@/lib/pandit-booking-data";

type VendorStatus = "pending" | "approved" | "rejected" | "suspended";

type VendorRecord = {
    id: string;
    name: string;
    phone: string;
    email: string;
    address: string;
    city: string;
    pincode: string;
    category: string;
    experienceYears: number;
    languages: string[];
    serviceArea: string;
    kycDocUrl: string | null;
    bankAccountName: string | null;
    bankIfsc: string | null;
    bankAccountLast4: string | null;
    status: VendorStatus;
    rating: number;
    active: boolean;
    bio: string;
};

type VendorBooking = {
    id: string;
    poojaType: string;
    bookingKind: string;
    fullName: string;
    phone: string;
    city: string;
    address: string;
    poojaDate: string;
    timeSlot: string;
    preferredLanguage: string;
    samagriNeeded: boolean | null;
    prasadNeeded: boolean | null;
    status: string;
    trackingStage: string;
    paymentStatus: string;
    amountPaise: number;
    specialInstructions: string;
    createdAt: string;
};

type VendorStats = {
    totalBookings: number;
    newRequests: number;
    acceptedBookings: number;
    completedBookings: number;
    cancelledBookings: number;
    totalEarningsPaise: number;
    pendingPayoutsPaise: number;
};

type PayoutRow = {
    id: string;
    bookingId: string;
    serviceName: string;
    date: string;
    grossPaise: number;
    commissionPaise: number;
    netPayablePaise: number;
    status: string;
};

type PayoutSummary = {
    commissionPercent: number;
    grossPaise: number;
    commissionPaise: number;
    netPayablePaise: number;
    settledPaise: number;
    pendingPaise: number;
    rows: PayoutRow[];
};

type TabKey = "bookings" | "profile" | "earnings" | "support";

function formatInr(paise: number, lang: Lang): string {
    const rupees = Math.round((Number(paise) || 0) / 100);
    return `₹${new Intl.NumberFormat(localeOf(lang)).format(rupees)}`;
}

function normalizeVendor(raw: Record<string, any>): VendorRecord {
    const statusRaw = String(raw.status ?? "pending").toLowerCase();
    const status: VendorStatus =
        statusRaw === "approved" || statusRaw === "rejected" || statusRaw === "suspended"
            ? statusRaw
            : "pending";
    return {
        id: String(raw.id ?? ""),
        name: String(raw.name ?? ""),
        phone: String(raw.phone ?? ""),
        email: String(raw.email ?? ""),
        address: String(raw.address ?? ""),
        city: String(raw.city ?? ""),
        pincode: String(raw.pincode ?? ""),
        category: String(raw.category ?? ""),
        experienceYears: Number(raw.experienceYears ?? raw.experience_years ?? 0),
        languages: Array.isArray(raw.languages) ? raw.languages.map(String) : [],
        serviceArea: String(raw.serviceArea ?? raw.service_area ?? ""),
        kycDocUrl: raw.kycDocUrl ?? raw.kyc_doc_url ?? null,
        bankAccountName: raw.bankAccountName ?? raw.bank_account_name ?? null,
        bankIfsc: raw.bankIfsc ?? raw.bank_ifsc ?? null,
        bankAccountLast4: raw.bankAccountLast4 ?? raw.bank_account_last4 ?? null,
        status,
        rating: Number(raw.rating ?? 0),
        active: Boolean(raw.active),
        bio: String(raw.bio ?? "")
    };
}

function normalizeBooking(raw: Record<string, any>): VendorBooking {
    return {
        id: String(raw.id ?? ""),
        poojaType: String(raw.poojaType ?? raw.pooja_type ?? "Service Booking"),
        bookingKind: String(raw.bookingKind ?? raw.booking_kind ?? "home"),
        fullName: String(raw.customerName ?? raw.fullName ?? raw.full_name ?? "Customer"),
        phone: String(raw.phone ?? ""),
        city: String(raw.city ?? ""),
        address: String(raw.address ?? ""),
        poojaDate: String(raw.poojaDate ?? raw.pooja_date ?? ""),
        timeSlot: String(raw.timeSlot ?? raw.time_slot ?? ""),
        preferredLanguage: String(raw.preferredLanguage ?? raw.preferred_language ?? ""),
        samagriNeeded: raw.samagriNeeded ?? raw.samagri_needed ?? null,
        prasadNeeded: raw.prasadNeeded ?? raw.prasad_needed ?? null,
        status: String(raw.status ?? "new").toLowerCase(),
        trackingStage: String(raw.trackingStage ?? raw.tracking_stage ?? "requested").toLowerCase(),
        paymentStatus: String(raw.paymentStatus ?? raw.payment_status ?? "unpaid").toLowerCase(),
        amountPaise: Number(raw.amountPaise ?? raw.amount_paise ?? 0),
        specialInstructions: String(raw.specialInstructions ?? raw.special_instructions ?? ""),
        createdAt: String(raw.createdAt ?? raw.created_at ?? "")
    };
}

function normalizeStats(
    raw: Record<string, any> | undefined,
    bookings: VendorBooking[],
    payouts: PayoutSummary
): VendorStats {
    if (raw) {
        return {
            totalBookings: Number(raw.totalBookings ?? raw.total_bookings ?? bookings.length),
            newRequests: Number(raw.newRequests ?? raw.new_requests ?? 0),
            acceptedBookings: Number(raw.acceptedBookings ?? raw.accepted_bookings ?? 0),
            completedBookings: Number(raw.completedBookings ?? raw.completed_bookings ?? 0),
            cancelledBookings: Number(raw.cancelledBookings ?? raw.cancelled_bookings ?? 0),
            totalEarningsPaise: Number(raw.totalEarningsPaise ?? payouts.netPayablePaise),
            pendingPayoutsPaise: Number(raw.pendingPayoutsPaise ?? payouts.pendingPaise)
        };
    }
    return {
        totalBookings: bookings.length,
        newRequests: bookings.filter((b) => b.status === "new").length,
        acceptedBookings: bookings.filter((b) => b.status === "confirmed").length,
        completedBookings: bookings.filter((b) => b.status === "done" || b.status === "completed").length,
        cancelledBookings: bookings.filter((b) => b.status === "cancelled").length,
        totalEarningsPaise: payouts.netPayablePaise,
        pendingPayoutsPaise: payouts.pendingPaise
    };
}

function normalizePayoutSummary(raw: Record<string, any> | undefined, bookings: VendorBooking[]): PayoutSummary {
    const commissionPercent = Number(raw?.commissionPercent ?? 15);
    const rawRows: any[] = Array.isArray(raw?.items)
        ? raw.items
        : Array.isArray(raw?.rows)
          ? raw.rows
          : [];

    const rows: PayoutRow[] =
        rawRows.length > 0
            ? rawRows.map((item, idx) => {
                  const bookingStatus = String(item.status ?? "").toLowerCase();
                  const paymentStatus = String(item.paymentStatus ?? item.payment_status ?? "unpaid").toLowerCase();
                  const payoutStatus =
                      bookingStatus === "done" && paymentStatus === "paid" ? "settled" : "unpaid";
                  return {
                      id: String(item.id ?? item.bookingId ?? `payout-${idx}`),
                      bookingId: String(item.bookingId ?? item.booking_id ?? item.id ?? ""),
                      serviceName: String(item.poojaType ?? item.serviceName ?? item.pooja_type ?? "Service"),
                      date: String(item.poojaDate ?? item.date ?? item.pooja_date ?? ""),
                      grossPaise: Number(item.grossPaise ?? item.gross_paise ?? 0),
                      commissionPaise: Number(item.commissionPaise ?? item.commission_paise ?? 0),
                      netPayablePaise: Number(item.netPayablePaise ?? item.net_payable_paise ?? 0),
                      status: payoutStatus
                  };
              })
            : bookings
                  .filter((b) => b.status !== "cancelled" && b.amountPaise > 0)
                  .map((b) => {
                      const commission = Math.round((b.amountPaise * commissionPercent) / 100);
                      return {
                          id: b.id,
                          bookingId: b.id,
                          serviceName: b.poojaType,
                          date: b.poojaDate || b.createdAt.slice(0, 10),
                          grossPaise: b.amountPaise,
                          commissionPaise: commission,
                          netPayablePaise: Math.max(0, b.amountPaise - commission),
                          status: b.paymentStatus === "paid" && b.status === "done" ? "settled" : "unpaid"
                      };
                  });

    const sumGross = rows.reduce((s, r) => s + r.grossPaise, 0);
    const sumCommission = rows.reduce((s, r) => s + r.commissionPaise, 0);
    const sumNet = rows.reduce((s, r) => s + r.netPayablePaise, 0);
    const sumSettled = rows
        .filter((r) => r.status === "settled" || r.status === "paid")
        .reduce((s, r) => s + r.netPayablePaise, 0);
    const sumPending = Math.max(0, sumNet - sumSettled);

    return {
        commissionPercent,
        grossPaise: Number(raw?.grossPaise ?? raw?.gross_paise ?? sumGross),
        commissionPaise: Number(raw?.commissionPaise ?? raw?.commission_paise ?? sumCommission),
        netPayablePaise: Number(raw?.netPayablePaise ?? raw?.net_payable_paise ?? sumNet),
        settledPaise: Number(raw?.settledPaise ?? raw?.settled_paise ?? sumSettled),
        pendingPaise: Number(raw?.pendingPayoutPaise ?? raw?.pendingPaise ?? sumPending),
        rows
    };
}

const STATUS_META: Record<
    VendorStatus,
    { label: string; badgeClass: string; alertClass: string; icon: string; message: string }
> = {
    approved: {
        label: "Approved & Live",
        badgeClass: "mp-badge-success",
        alertClass: "mp-alert-success",
        icon: "fas fa-check-circle",
        message: "Your partner profile is verified and live. You can manage assigned bookings and track payouts here."
    },
    pending: {
        label: "Pending Admin Approval",
        badgeClass: "mp-badge-warning",
        alertClass: "mp-alert-warning",
        icon: "fas fa-clock",
        message: "Har service provider ko Admin Approval ke baad hi website par live kiya jayega. Your profile is under review."
    },
    rejected: {
        label: "Application Rejected",
        badgeClass: "mp-badge-danger",
        alertClass: "mp-alert-error",
        icon: "fas fa-times-circle",
        message: "Your application could not be approved. Please update your details or submit a ticket in Help & Complaints."
    },
    suspended: {
        label: "Account Suspended",
        badgeClass: "mp-badge-danger",
        alertClass: "mp-alert-error",
        icon: "fas fa-ban",
        message: "Your partner account is currently suspended. Contact our support team via Help & Complaints for resolution."
    }
};

export default function VendorDashboard() {
    const { lang, tr } = useLang();
    const { whatsapp } = useSiteConfig();

    const [loading, setLoading] = useState(true);
    const [unauthenticated, setUnauthenticated] = useState(false);
    const [loadError, setLoadError] = useState("");

    const [vendor, setVendor] = useState<VendorRecord | null>(null);
    const [bookings, setBookings] = useState<VendorBooking[]>([]);
    const [stats, setStats] = useState<VendorStats | null>(null);
    const [payoutSummary, setPayoutSummary] = useState<PayoutSummary | null>(null);

    const [activeTab, setActiveTab] = useState<TabKey>("bookings");
    const [bookingFilter, setBookingFilter] = useState<string>("all");
    const [actionBookingId, setActionBookingId] = useState<string | null>(null);
    const [bookingMsg, setBookingMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

    // Profile edit form state
    const [bio, setBio] = useState("");
    const [serviceArea, setServiceArea] = useState("");
    const [experienceYears, setExperienceYears] = useState("0");
    const [languages, setLanguages] = useState<string[]>([]);
    const [savingProfile, setSavingProfile] = useState(false);
    const [profileMsg, setProfileMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

    // Support ticket state
    const [ticketMessage, setTicketMessage] = useState("");
    const [sendingTicket, setSendingTicket] = useState(false);
    const [ticketResult, setTicketResult] = useState<{ kind: "ok" | "err"; text: string; refId?: string } | null>(null);

    const loadDashboard = useCallback(async () => {
        setLoading(true);
        setLoadError("");
        try {
            const res = await fetch("/api/vendors/me", { cache: "no-store" });
            if (res.status === 401) {
                setUnauthenticated(true);
                setVendor(null);
                return;
            }
            setUnauthenticated(false);
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                setLoadError(data?.error || tr("Unable to load Vendor Dashboard right now."));
                return;
            }
            if (!data?.vendor) {
                setVendor(null);
                setBookings([]);
                setStats(null);
                setPayoutSummary(null);
                return;
            }
            const v = normalizeVendor(data.vendor);
            const list = Array.isArray(data.bookings) ? data.bookings.map(normalizeBooking) : [];
            const normalizedPayouts = normalizePayoutSummary(data.payoutSummary, list);
            setVendor(v);
            setBookings(list);
            setPayoutSummary(normalizedPayouts);
            setStats(normalizeStats(data.stats, list, normalizedPayouts));

            setBio(v.bio);
            setServiceArea(v.serviceArea);
            setExperienceYears(String(v.experienceYears));
            setLanguages(v.languages);
        } catch {
            setLoadError(tr("Network error while loading your Vendor Dashboard."));
        } finally {
            setLoading(false);
        }
    }, [tr]);

    useEffect(() => {
        loadDashboard();
    }, [loadDashboard]);

    const filteredBookings = useMemo(() => {
        if (bookingFilter === "all") return bookings;
        if (bookingFilter === "new") {
            return bookings.filter(
                (b) =>
                    b.status === "new" ||
                    b.status === "pending" ||
                    b.trackingStage === "requested" ||
                    b.trackingStage === "provider_assigned"
            );
        }
        if (bookingFilter === "accepted") {
            return bookings.filter(
                (b) =>
                    b.status === "confirmed" ||
                    b.status === "accepted" ||
                    b.trackingStage === "accepted" ||
                    b.trackingStage === "scheduled"
            );
        }
        if (bookingFilter === "completed") {
            return bookings.filter(
                (b) => b.status === "done" || b.status === "completed" || b.trackingStage === "completed"
            );
        }
        if (bookingFilter === "cancelled") {
            return bookings.filter((b) => b.status === "cancelled" || b.trackingStage === "cancelled");
        }
        return bookings;
    }, [bookings, bookingFilter]);

    const handleBookingAction = async (bookingId: string, action: "accept_booking" | "reject_booking") => {
        setActionBookingId(bookingId);
        setBookingMsg(null);
        try {
            const res = await fetch("/api/vendors/me", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action, bookingId })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                setBookingMsg({ kind: "err", text: data?.error || tr("Failed to update booking status.") });
                return;
            }
            setBookingMsg({
                kind: "ok",
                text: action === "accept_booking" ? tr("Booking accepted successfully.") : tr("Booking rejected.")
            });
            await loadDashboard();
        } catch {
            setBookingMsg({ kind: "err", text: tr("Network error while updating booking.") });
        } finally {
            setActionBookingId(null);
        }
    };

    const toggleLanguage = (item: string) => {
        setLanguages((prev) =>
            prev.includes(item) ? prev.filter((l) => l !== item) : [...prev, item]
        );
    };

    const handleSaveProfile = async (e: FormEvent) => {
        e.preventDefault();
        setProfileMsg(null);
        const expNum = Number.parseInt(experienceYears, 10);
        if (Number.isNaN(expNum) || expNum < 0 || expNum > 80) {
            setProfileMsg({ kind: "err", text: tr("Experience years must be between 0 and 80.") });
            return;
        }
        if (languages.length === 0) {
            setProfileMsg({ kind: "err", text: tr("Select at least one language.") });
            return;
        }
        if (!serviceArea.trim()) {
            setProfileMsg({ kind: "err", text: tr("Service area cannot be empty.") });
            return;
        }

        setSavingProfile(true);
        try {
            const res = await fetch("/api/vendors/me", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: "update_profile",
                    bio: bio.trim(),
                    serviceArea: serviceArea.trim(),
                    experienceYears: expNum,
                    languages
                })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                setProfileMsg({ kind: "err", text: data?.error || tr("Could not save profile updates.") });
                return;
            }
            setProfileMsg({ kind: "ok", text: tr("Profile & service area updated successfully.") });
            await loadDashboard();
        } catch {
            setProfileMsg({ kind: "err", text: tr("Network error while saving profile.") });
        } finally {
            setSavingProfile(false);
        }
    };

    const handleSupportSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!vendor) return;
        setTicketResult(null);
        const msg = ticketMessage.trim();
        if (msg.length < 10) {
            setTicketResult({ kind: "err", text: tr("Please describe your issue in at least 10 characters.") });
            return;
        }
        setSendingTicket(true);
        const cleanPhone = /^\+?[0-9 ]{10,15}$/.test(vendor.phone.trim()) ? vendor.phone.trim() : undefined;
        try {
            const res = await fetch("/api/enquiries", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    fullName: vendor.name.slice(0, 100),
                    phone: cleanPhone,
                    email: vendor.email || undefined,
                    topic: "vendor_support",
                    message: `[Vendor ID: ${vendor.id}] ${msg}`.slice(0, 2000),
                    lang
                })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                setTicketResult({ kind: "err", text: data?.error || tr("Could not submit support ticket.") });
                return;
            }
            setTicketMessage("");
            setTicketResult({
                kind: "ok",
                text: tr("Support ticket submitted. Our partner desk will respond shortly."),
                refId: data?.id ? String(data.id) : undefined
            });
        } catch {
            setTicketResult({ kind: "err", text: tr("Network error while submitting support ticket.") });
        } finally {
            setSendingTicket(false);
        }
    };

    const whatsappDigits = (whatsapp || "").replace(/\D/g, "");
    const whatsappSupportHref = whatsappDigits
        ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
              `Namaste! Vendor support query from ${vendor?.name ?? "Partner"} (${vendor?.id ?? ""}).`
          )}`
        : "";

    const renderContent = () => {
        if (loading) {
            return (
                <div className="mp-empty">
                    <i className="fas fa-spinner fa-spin" aria-hidden="true"></i>
                    <p>{tr("Loading your Vendor Portal...")}</p>
                </div>
            );
        }

        if (unauthenticated) {
            return (
                <div className="mp-card mp-card-lg" style={{ textAlign: "center", alignItems: "center", maxWidth: 620, margin: "0 auto" }}>
                    <span className="mp-card-icon">
                        <i className="fas fa-lock" aria-hidden="true"></i>
                    </span>
                    <h2 className="mp-card-title" style={{ fontSize: "1.45rem" }}>{tr("Partner Login Required")}</h2>
                    <p className="mp-card-desc">
                        {tr(
                            "Please sign in with your registered partner mobile number or email to access bookings, profile settings, and payout records."
                        )}
                    </p>
                    <div className="mp-inline-actions" style={{ justifyContent: "center" }}>
                        <Link href="/login?next=%2Fvendor%2Fdashboard" className="mp-btn">
                            <i className="fas fa-sign-in-alt" aria-hidden="true"></i>{" "}
                            {tr("Login to Vendor Dashboard")}
                        </Link>
                        <Link href="/vendor" className="mp-btn-ghost">
                            {tr("Register as a Partner")}
                        </Link>
                    </div>
                </div>
            );
        }

        if (loadError) {
            return (
                <div className="mp-alert mp-alert-error" role="alert" style={{ flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}>
                        <i className="fas fa-exclamation-triangle" aria-hidden="true"></i>
                        <span>{loadError}</span>
                    </div>
                    <button type="button" className="mp-btn-ghost mp-btn-sm" onClick={loadDashboard}>
                        <i className="fas fa-sync-alt" aria-hidden="true"></i> {tr("Retry")}
                    </button>
                </div>
            );
        }

        if (!vendor) {
            return (
                <div className="mp-empty" style={{ maxWidth: 640, margin: "0 auto" }}>
                    <i className="fas fa-user-plus" aria-hidden="true"></i>
                    <h2 className="mp-card-title" style={{ fontSize: "1.4rem" }}>
                        {tr("No Partner Profile Linked Yet")}
                    </h2>
                    <p className="mp-card-desc">
                        {tr("Complete your vendor registration to get verified by Admin and start receiving bookings.")}
                    </p>
                    <Link href="/vendor" className="mp-btn">
                        <i className="fas fa-handshake" aria-hidden="true"></i>{" "}
                        {tr("Become a Partner")}
                    </Link>
                </div>
            );
        }

        const statusMeta = STATUS_META[vendor.status];
        const safePayouts = payoutSummary ?? normalizePayoutSummary(undefined, bookings);
        const safeStats = stats ?? normalizeStats(undefined, bookings, safePayouts);

        const kpiCards = [
            { label: "Total Bookings", value: String(safeStats.totalBookings), sub: "All assigned requests" },
            { label: "New Requests", value: String(safeStats.newRequests), sub: "Awaiting action" },
            { label: "Accepted Bookings", value: String(safeStats.acceptedBookings), sub: "Confirmed / scheduled" },
            { label: "Completed Bookings", value: String(safeStats.completedBookings), sub: "Fulfilled services" },
            { label: "Cancelled Bookings", value: String(safeStats.cancelledBookings), sub: "Closed / rejected" },
            {
                label: "Total Earnings",
                value: formatInr(safeStats.totalEarningsPaise || safePayouts.netPayablePaise, lang),
                sub: "Net payable"
            },
            {
                label: "Pending Payouts",
                value: formatInr(safeStats.pendingPayoutsPaise || safePayouts.pendingPaise, lang),
                sub: "Awaiting settlement"
            }
        ];

        const tabs: { key: TabKey; label: string; icon: string }[] = [
            { key: "bookings", label: "Bookings", icon: "fas fa-list-ul" },
            { key: "profile", label: "Profile & Area", icon: "fas fa-user-cog" },
            { key: "earnings", label: "Earnings & Payouts", icon: "fas fa-money-check-alt" },
            { key: "support", label: "Help & Complaints", icon: "fas fa-headset" }
        ];

        return (
            <>
                {/* Vendor Header Card */}
                <div className="mp-card" style={{ marginBottom: "1.25rem", flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                        <div className="mp-chips" style={{ marginBottom: "0.45rem" }}>
                            <span className="mp-badge mp-badge-gold">{vendor.category}</span>
                            <span className={`mp-badge ${statusMeta.badgeClass}`}>
                                {tr(statusMeta.label)}
                            </span>
                        </div>
                        <h2 className="mp-card-title" style={{ fontSize: "1.38rem" }}>{vendor.name}</h2>
                        <div className="mp-card-meta" style={{ marginTop: "0.3rem" }}>
                            <span><i className="fas fa-map-marker-alt" aria-hidden="true"></i> {vendor.city}</span>
                            <span><i className="fas fa-award" aria-hidden="true"></i> {vendor.experienceYears} {tr("yrs exp")}</span>
                            <span><i className="fas fa-compass" aria-hidden="true"></i> {vendor.serviceArea || tr("Not set")}</span>
                            {vendor.rating > 0 && (
                                <span><i className="fas fa-star" aria-hidden="true"></i> {vendor.rating.toFixed(1)}</span>
                            )}
                        </div>
                    </div>
                    <button type="button" className="mp-btn-ghost mp-btn-sm" onClick={loadDashboard}>
                        <i className="fas fa-sync-alt" aria-hidden="true"></i> {tr("Refresh")}
                    </button>
                </div>

                {/* Approval Status Banner */}
                <div className={`mp-alert ${statusMeta.alertClass}`} style={{ marginBottom: "1.5rem" }}>
                    <i className={statusMeta.icon} aria-hidden="true"></i>
                    <div>
                        <strong style={{ display: "block", marginBottom: "0.18rem" }}>
                            {tr(statusMeta.label)}
                        </strong>
                        <span>{tr(statusMeta.message)}</span>
                    </div>
                </div>

                {/* KPI Grid */}
                <section className="mp-kpi-grid" aria-label={tr("Vendor Key Metrics")}>
                    {kpiCards.map((kpi) => (
                        <div key={kpi.label} className="mp-kpi">
                            <span className="mp-kpi-label">{tr(kpi.label)}</span>
                            <strong className="mp-kpi-value">{kpi.value}</strong>
                            <span className="mp-kpi-sub">{tr(kpi.sub)}</span>
                        </div>
                    ))}
                </section>

                {/* Tab Navigation */}
                <div className="mp-tabs" role="tablist" aria-label={tr("Vendor Dashboard Sections")} style={{ marginBottom: "1.5rem" }}>
                    {tabs.map((tab) => {
                        const isActive = activeTab === tab.key;
                        return (
                            <button
                                key={tab.key}
                                type="button"
                                role="tab"
                                aria-selected={isActive}
                                onClick={() => setActiveTab(tab.key)}
                                className={`mp-tab ${isActive ? "mp-tab-active" : ""}`}
                            >
                                <i className={tab.icon} aria-hidden="true"></i> {tr(tab.label)}
                            </button>
                        );
                    })}
                </div>

                {/* Tab 1: Bookings */}
                {activeTab === "bookings" && (
                    <section className="mp-card mp-card-lg">
                        <div className="mp-card-head" style={{ flexWrap: "wrap", alignItems: "center" }}>
                            <h3 className="mp-card-title" style={{ fontSize: "1.22rem" }}>{tr("Assigned Bookings")}</h3>
                            <div className="mp-chips">
                                {[
                                    ["all", "All"],
                                    ["new", "New"],
                                    ["accepted", "Accepted"],
                                    ["completed", "Completed"],
                                    ["cancelled", "Cancelled"]
                                ].map(([k, lbl]) => (
                                    <button
                                        key={k}
                                        type="button"
                                        className={`mp-chip-btn ${bookingFilter === k ? "mp-chip-active" : ""}`}
                                        onClick={() => setBookingFilter(k)}
                                    >
                                        {tr(lbl)}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {bookingMsg && (
                            <div
                                className={`mp-alert ${bookingMsg.kind === "ok" ? "mp-alert-success" : "mp-alert-error"}`}
                                role="status"
                            >
                                <i className={bookingMsg.kind === "ok" ? "fas fa-check-circle" : "fas fa-exclamation-triangle"} aria-hidden="true"></i>
                                <span>{bookingMsg.text}</span>
                            </div>
                        )}

                        {filteredBookings.length === 0 ? (
                            <div className="mp-empty">
                                <i className="fas fa-calendar-times" aria-hidden="true"></i>
                                <p>{tr("No bookings in this view yet. Approved partners automatically see new assigned requests here.")}</p>
                            </div>
                        ) : (
                            <div style={{ display: "grid", gap: "1rem" }}>
                                {filteredBookings.map((b) => {
                                    const canAccept = b.status === "new";
                                    const canReject = b.status === "new" || b.status === "confirmed";
                                    const isBusy = actionBookingId === b.id;
                                    return (
                                        <article key={b.id} className="mp-summary">
                                            <div className="mp-card-head" style={{ flexWrap: "wrap" }}>
                                                <div>
                                                    <div className="mp-chips" style={{ marginBottom: "0.35rem" }}>
                                                        <span className="mp-badge mp-badge-accent">{b.bookingKind}</span>
                                                        <span className="mp-badge mp-badge-gold">{b.trackingStage || b.status}</span>
                                                        <span className="mp-badge mp-badge-muted">{b.paymentStatus}</span>
                                                    </div>
                                                    <h4 className="mp-card-title">{b.poojaType}</h4>
                                                    <span className="mp-hint">Ref: {b.id}</span>
                                                </div>
                                                {b.amountPaise > 0 && (
                                                    <div className="mp-price">{formatInr(b.amountPaise, lang)}</div>
                                                )}
                                            </div>

                                            <div className="mp-card-meta">
                                                <span><i className="fas fa-user" aria-hidden="true"></i> {b.fullName}</span>
                                                {b.poojaDate && <span><i className="fas fa-calendar" aria-hidden="true"></i> {b.poojaDate}</span>}
                                                {b.timeSlot && <span><i className="fas fa-clock" aria-hidden="true"></i> {b.timeSlot}</span>}
                                                {b.city && <span><i className="fas fa-map-marker-alt" aria-hidden="true"></i> {b.city}</span>}
                                                {b.preferredLanguage && <span><i className="fas fa-language" aria-hidden="true"></i> {b.preferredLanguage}</span>}
                                                {b.samagriNeeded !== null && (
                                                    <span>{tr("Samagri")}: {b.samagriNeeded ? tr("Yes") : tr("No")}</span>
                                                )}
                                                {b.prasadNeeded !== null && (
                                                    <span>{tr("Prasad")}: {b.prasadNeeded ? tr("Yes") : tr("No")}</span>
                                                )}
                                            </div>

                                            {b.address && (
                                                <p className="mp-card-desc">
                                                    <strong>{tr("Location")}:</strong> {b.address}
                                                </p>
                                            )}

                                            {b.specialInstructions && (
                                                <p className="mp-card-desc">
                                                    <strong>{tr("Notes")}:</strong> {b.specialInstructions}
                                                </p>
                                            )}

                                            <div className="mp-inline-actions">
                                                {canAccept && (
                                                    <button
                                                        type="button"
                                                        className="mp-btn mp-btn-sm"
                                                        disabled={isBusy}
                                                        onClick={() => handleBookingAction(b.id, "accept_booking")}
                                                    >
                                                        <i className="fas fa-check" aria-hidden="true"></i>{" "}
                                                        {isBusy ? tr("Updating...") : tr("Accept")}
                                                    </button>
                                                )}
                                                {canReject && (
                                                    <button
                                                        type="button"
                                                        className="mp-btn mp-btn-danger mp-btn-sm"
                                                        disabled={isBusy}
                                                        onClick={() => handleBookingAction(b.id, "reject_booking")}
                                                    >
                                                        <i className="fas fa-times" aria-hidden="true"></i>{" "}
                                                        {tr("Reject")}
                                                    </button>
                                                )}
                                                {b.phone && (b.trackingStage === "accepted" || b.status === "confirmed") && (
                                                    <a href={`tel:${b.phone}`} className="mp-btn-ghost mp-btn-sm">
                                                        <i className="fas fa-phone-alt" aria-hidden="true"></i>{" "}
                                                        {tr("Call Customer")} ({b.phone})
                                                    </a>
                                                )}
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        )}
                    </section>
                )}

                {/* Tab 2: Profile & Area */}
                {activeTab === "profile" && (
                    <section className="mp-card mp-card-lg">
                        <div>
                            <h3 className="mp-card-title" style={{ fontSize: "1.22rem", marginBottom: "0.25rem" }}>
                                {tr("Update Profile & Service Area")}
                            </h3>
                            <p className="mp-hint">
                                {tr("Keep your bio, languages, experience, and service coverage updated. To change verified identity/bank info, open a ticket in Help & Complaints.")}
                            </p>
                        </div>

                        <form className="mp-form" onSubmit={handleSaveProfile}>
                            <div className="mp-form-grid">
                                <div className="mp-field">
                                    <label className="mp-label" htmlFor="dash-service-area">{tr("Service Area")}</label>
                                    <input
                                        id="dash-service-area"
                                        className="mp-input"
                                        type="text"
                                        value={serviceArea}
                                        onChange={(e) => setServiceArea(e.target.value)}
                                        required
                                    />
                                </div>
                                <div className="mp-field">
                                    <label className="mp-label" htmlFor="dash-experience">{tr("Experience (Years)")}</label>
                                    <input
                                        id="dash-experience"
                                        className="mp-input"
                                        type="number"
                                        min={0}
                                        max={80}
                                        value={experienceYears}
                                        onChange={(e) => setExperienceYears(e.target.value)}
                                        required
                                    />
                                </div>

                                <div className="mp-field mp-field-full">
                                    <span className="mp-label">{tr("Languages")}</span>
                                    <div className="mp-chips" role="group" aria-label={tr("Languages")}>
                                        {PREFERRED_LANGUAGES.map((item) => {
                                            const active = languages.includes(item);
                                            return (
                                                <button
                                                    key={item}
                                                    type="button"
                                                    aria-pressed={active}
                                                    className={`mp-chip-btn ${active ? "mp-chip-active" : ""}`}
                                                    onClick={() => toggleLanguage(item)}
                                                >
                                                    {active ? "✓ " : ""}{tr(item)}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div className="mp-field mp-field-full">
                                    <label className="mp-label" htmlFor="dash-bio">{tr("Bio / Service Overview")}</label>
                                    <textarea
                                        id="dash-bio"
                                        className="mp-textarea"
                                        rows={4}
                                        value={bio}
                                        onChange={(e) => setBio(e.target.value)}
                                    />
                                </div>
                            </div>

                            {profileMsg && (
                                <div
                                    className={`mp-alert ${profileMsg.kind === "ok" ? "mp-alert-success" : "mp-alert-error"}`}
                                    role="status"
                                >
                                    <i className={profileMsg.kind === "ok" ? "fas fa-check-circle" : "fas fa-exclamation-triangle"} aria-hidden="true"></i>
                                    <span>{profileMsg.text}</span>
                                </div>
                            )}

                            <div className="mp-inline-actions">
                                <button type="submit" className="mp-btn" disabled={savingProfile}>
                                    <i className={savingProfile ? "fas fa-spinner fa-spin" : "fas fa-save"} aria-hidden="true"></i>{" "}
                                    {savingProfile ? tr("Saving...") : tr("Save Profile Updates")}
                                </button>
                            </div>
                        </form>

                        <div className="mp-summary">
                            <h4 className="mp-summary-title">{tr("Verified Account Details (Read-only)")}</h4>
                            <div className="mp-summary-row">
                                <span>{tr("Phone")}</span>
                                <strong>{vendor.phone}</strong>
                            </div>
                            <div className="mp-summary-row">
                                <span>{tr("Email")}</span>
                                <strong>{vendor.email}</strong>
                            </div>
                            <div className="mp-summary-row">
                                <span>{tr("Address")}</span>
                                <span>{vendor.address}, {vendor.city} - {vendor.pincode}</span>
                            </div>
                            <div className="mp-summary-row">
                                <span>{tr("KYC Doc")}</span>
                                <span>
                                    {vendor.kycDocUrl ? (
                                        <a href={vendor.kycDocUrl} target="_blank" rel="noopener noreferrer" style={{ color: "var(--gold)" }}>
                                            {tr("View Submitted Document")}
                                        </a>
                                    ) : (
                                        tr("Not uploaded")
                                    )}
                                </span>
                            </div>
                            <div className="mp-summary-row">
                                <span>{tr("Bank Info")}</span>
                                <span>
                                    {vendor.bankAccountLast4
                                        ? `${vendor.bankAccountName || ""} (${vendor.bankIfsc || "IFSC pending"}) •••• ${vendor.bankAccountLast4}`
                                        : tr("Pending offline verification")}
                                </span>
                            </div>
                        </div>
                    </section>
                )}

                {/* Tab 3: Earnings & Payouts */}
                {activeTab === "earnings" && (
                    <section className="mp-card mp-card-lg">
                        <h3 className="mp-card-title" style={{ fontSize: "1.22rem" }}>{tr("Earnings & Payout Summary")}</h3>

                        <div className="mp-kpi-grid" style={{ marginBottom: "0.75rem" }}>
                            <div className="mp-kpi">
                                <span className="mp-kpi-label">{tr("Gross Revenue")}</span>
                                <strong className="mp-kpi-value">{formatInr(safePayouts.grossPaise, lang)}</strong>
                            </div>
                            <div className="mp-kpi">
                                <span className="mp-kpi-label">{tr("Platform Commission")} ({safePayouts.commissionPercent}%)</span>
                                <strong className="mp-kpi-value" style={{ color: "var(--danger)" }}>{formatInr(safePayouts.commissionPaise, lang)}</strong>
                            </div>
                            <div className="mp-kpi">
                                <span className="mp-kpi-label">{tr("Net Payable")}</span>
                                <strong className="mp-kpi-value">{formatInr(safePayouts.netPayablePaise, lang)}</strong>
                            </div>
                            <div className="mp-kpi">
                                <span className="mp-kpi-label">{tr("Settled / Pending")}</span>
                                <strong className="mp-kpi-value" style={{ color: "var(--success)" }}>{formatInr(safePayouts.settledPaise, lang)}</strong>
                                <span className="mp-kpi-sub">{tr("Pending")}: {formatInr(safePayouts.pendingPaise, lang)}</span>
                            </div>
                        </div>

                        {safePayouts.rows.length === 0 ? (
                            <div className="mp-empty">
                                <i className="fas fa-wallet" aria-hidden="true"></i>
                                <p>{tr("No payout records yet. Completed paid bookings will appear here with commission breakdown.")}</p>
                            </div>
                        ) : (
                            <div className="mp-table-wrap">
                                <table className="mp-table">
                                    <thead>
                                        <tr>
                                            <th>{tr("Service / Booking")}</th>
                                            <th>{tr("Date")}</th>
                                            <th>{tr("Gross")}</th>
                                            <th>{tr("Commission")}</th>
                                            <th>{tr("Net Payable")}</th>
                                            <th>{tr("Status")}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {safePayouts.rows.map((row) => (
                                            <tr key={row.id}>
                                                <td>
                                                    <strong>{row.serviceName}</strong>
                                                    <div className="mp-hint">{row.bookingId}</div>
                                                </td>
                                                <td>{row.date || "—"}</td>
                                                <td>{formatInr(row.grossPaise, lang)}</td>
                                                <td>{formatInr(row.commissionPaise, lang)}</td>
                                                <td style={{ color: "var(--gold)", fontWeight: 700 }}>
                                                    {formatInr(row.netPayablePaise, lang)}
                                                </td>
                                                <td>
                                                    <span
                                                        className={`mp-badge ${
                                                            row.status === "settled" || row.status === "paid"
                                                                ? "mp-badge-success"
                                                                : "mp-badge-warning"
                                                        }`}
                                                    >
                                                        {row.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                )}

                {/* Tab 4: Help & Complaints */}
                {activeTab === "support" && (
                    <section className="mp-card mp-card-lg">
                        <div>
                            <h3 className="mp-card-title" style={{ fontSize: "1.22rem", marginBottom: "0.25rem" }}>
                                {tr("Help & Complaints")}
                            </h3>
                            <p className="mp-hint">
                                {tr("Submit a ticket for KYC verification, booking disputes, payout inquiries, or profile corrections.")}
                            </p>
                        </div>

                        <form className="mp-form" onSubmit={handleSupportSubmit}>
                            <div className="mp-field">
                                <label className="mp-label" htmlFor="vendor-support-msg">
                                    {tr("Describe Your Query or Complaint")} *
                                </label>
                                <textarea
                                    id="vendor-support-msg"
                                    className="mp-textarea"
                                    rows={4}
                                    value={ticketMessage}
                                    onChange={(e) => setTicketMessage(e.target.value)}
                                    placeholder={tr("Include booking reference ID or settlement date if applicable...")}
                                    required
                                />
                            </div>

                            {ticketResult && (
                                <div
                                    className={`mp-alert ${ticketResult.kind === "ok" ? "mp-alert-success" : "mp-alert-error"}`}
                                    role="status"
                                >
                                    <i className={ticketResult.kind === "ok" ? "fas fa-check-circle" : "fas fa-exclamation-triangle"} aria-hidden="true"></i>
                                    <div>
                                        <span>{ticketResult.text}</span>
                                        {ticketResult.refId && (
                                            <div className="mp-hint" style={{ marginTop: "0.25rem", color: "var(--gold)" }}>
                                                {tr("Ticket Ref")}: <code>{ticketResult.refId}</code>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            <div className="mp-inline-actions">
                                <button type="submit" className="mp-btn" disabled={sendingTicket}>
                                    <i className={sendingTicket ? "fas fa-spinner fa-spin" : "fas fa-paper-plane"} aria-hidden="true"></i>{" "}
                                    {sendingTicket ? tr("Submitting Ticket...") : tr("Submit Support Ticket")}
                                </button>
                                {whatsappSupportHref && (
                                    <a
                                        href={whatsappSupportHref}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="mp-btn mp-btn-whatsapp"
                                    >
                                        <i className="fab fa-whatsapp" aria-hidden="true"></i>{" "}
                                        {tr("WhatsApp Partner Support")}
                                    </a>
                                )}
                            </div>
                        </form>
                    </section>
                )}
            </>
        );
    };

    return (
        <>
            <SubNavbar>
                <li><Link className="nav-link" href="/">{tr("Home")}</Link></li>
                <li><Link className="nav-link" href="/vendor">{tr("Partner Registration")}</Link></li>
                <li><Link className="nav-link" href="/support">{tr("Support")}</Link></li>
            </SubNavbar>

            <main className="mp-page">
                <div className="mp-container">
                    <header className="mp-hero">
                        <span className="mp-eyebrow">
                            <i className="fas fa-store" aria-hidden="true"></i>{" "}
                            {tr("Mobile-First Vendor Portal")}
                        </span>
                        <h1 className="mp-title">{tr("Vendor Dashboard")}</h1>
                        <p className="mp-subtitle">
                            {tr("Manage assigned bookings, update your profile & service area, and track payouts.")}
                        </p>
                    </header>

                    {renderContent()}
                </div>
            </main>
        </>
    );
}
