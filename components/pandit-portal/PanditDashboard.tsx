"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "@/components/LocalLink";
import SubNavbar from "@/components/SubNavbar";
import { useLang } from "@/lib/lang";
import { localeOf } from "@/lib/i18n/config";
import { PANDIT_CITIES, PREFERRED_LANGUAGES, TIME_SLOTS } from "@/lib/pandit-booking-data";
import { FALLBACK_TEMPLES } from "@/lib/online-puja-data";
import { panditLogout } from "@/app/[lang]/pandit/actions";

export type PanditProfile = {
    id: string;
    name: string;
    phone: string | null;
    email: string | null;
    city: string | null;
    languages: string[];
    specialties: string[];
    experience_years: number | null;
    photo_url: string | null;
    bio: string | null;
    available_slots: string[];
    upi_id: string | null;
    approval_status: "pending" | "approved" | "rejected" | "suspended";
    rejection_reason: string | null;
    active: boolean;
};

type PanditListing = {
    id: string;
    created_at?: string;
    kind: "pandit_puja" | "online_puja";
    title: string;
    descr: string;
    city: string;
    temple_slug: string;
    category?: string | null;
    duration: string;
    price_paise: number;
    languages: string[];
    samagri_included: boolean;
    prasad_available: boolean;
    prasad_fee_paise: number;
    includes: string[];
    excludes: string[];
    cancellation_policy: string;
    approval_status: "pending" | "approved" | "rejected";
    rejection_reason: string | null;
    active: boolean;
};

type BookingRow = {
    id: string;
    created_at?: string;
    full_name?: string;
    phone?: string;
    pooja_type?: string;
    pooja_date?: string;
    address?: string;
    status?: string;
    tracking_stage?: string | null;
    booking_kind?: string | null;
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

type BookingStats = {
    total: number;
    pending: number;
    accepted: number;
    scheduled: number;
    completed: number;
    cancelled: number;
    grossPaise: number;
    commissionPaise: number;
    netPayablePaise: number;
};

const EMPTY_STATS: BookingStats = {
    total: 0,
    pending: 0,
    accepted: 0,
    scheduled: 0,
    completed: 0,
    cancelled: 0,
    grossPaise: 0,
    commissionPaise: 0,
    netPayablePaise: 0
};

type TabKey = "services" | "bookings" | "profile" | "earnings";

type ListingFormState = {
    kind: "pandit_puja" | "online_puja";
    title: string;
    category: string;
    descr: string;
    city: string;
    templeSlug: string;
    duration: string;
    priceRupees: string;
    languages: string[];
    samagriIncluded: boolean;
    prasadAvailable: boolean;
    prasadFeeRupees: string;
    includes: string;
    excludes: string;
    cancellationPolicy: string;
};

const LISTING_CATEGORY_SUGGESTIONS = [
    "Home & Vastu",
    "Vivah Sanskar",
    "Shiva Ritual",
    "Katha & Vrat",
    "Dosha Nivaran",
    "Havan & Yagya",
    "Navgraha Shanti",
    "Ganesh Puja"
];

function makeEmptyListing(defaultCity: string, defaultLangs: string[]): ListingFormState {
    return {
        kind: "pandit_puja",
        title: "",
        category: "",
        descr: "",
        city: defaultCity || PANDIT_CITIES[0],
        templeSlug: FALLBACK_TEMPLES[0]?.slug ?? "",
        duration: "1.5 - 2 hours",
        priceRupees: "2100",
        languages: defaultLangs.length > 0 ? [...defaultLangs] : ["Hindi", "Sanskrit"],
        samagriIncluded: false,
        prasadAvailable: false,
        prasadFeeRupees: "251",
        includes: "",
        excludes: "",
        cancellationPolicy: "Free cancellation or rescheduling up to 24 hours before the scheduled slot."
    };
}

function formatINR(paise: number, locale: string) {
    return new Intl.NumberFormat(locale, {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0
    }).format(Math.round((paise || 0) / 100));
}

function splitLinesOrCommas(value: string): string[] {
    return value
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
}

function whatsappHref(phone: string | undefined, text: string): string {
    const digits = (phone || "").replace(/\D/g, "");
    const target = digits.length === 10 ? `91${digits}` : digits;
    return `https://wa.me/${target}?text=${encodeURIComponent(text)}`;
}

function approvalBadgeMeta(status: string | undefined) {
    if (status === "approved") return { cls: "is-approved", icon: "fas fa-circle-check", label: "Approved & Live" };
    if (status === "rejected") return { cls: "is-rejected", icon: "fas fa-circle-xmark", label: "Rejected" };
    if (status === "suspended") return { cls: "is-suspended", icon: "fas fa-ban", label: "Suspended" };
    return { cls: "is-pending", icon: "fas fa-hourglass-half", label: "Pending Review" };
}

function bookingStatusPill(b: BookingRow) {
    const stage = (b.tracking_stage || "").toLowerCase();
    const status = (b.status || "").toLowerCase();
    if (stage === "completed" || status === "done") return { cls: "is-approved", label: "Completed" };
    if (stage === "scheduled") return { cls: "is-info", label: "Scheduled" };
    if (stage === "accepted" || status === "confirmed") return { cls: "is-info", label: "Accepted" };
    if (status === "cancelled") return { cls: "is-cancelled", label: "Cancelled" };
    return { cls: "is-pending", label: "Pending / New" };
}

type Props = {
    initialPandit: PanditProfile;
};

export default function PanditDashboard({ initialPandit }: Props) {
    const { lang, tr } = useLang();
    const locale = localeOf(lang);

    const [tab, setTab] = useState<TabKey>("services");
    const [pandit, setPandit] = useState<PanditProfile>(initialPandit);

    const [listings, setListings] = useState<PanditListing[]>([]);
    const [listingsLoading, setListingsLoading] = useState(true);

    const [assigned, setAssigned] = useState<BookingRow[]>([]);
    const [openRequests, setOpenRequests] = useState<BookingRow[]>([]);
    const [stats, setStats] = useState<BookingStats>(EMPTY_STATS);
    const [bookingsLoading, setBookingsLoading] = useState(true);

    const [bannerMsg, setBannerMsg] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);
    const [actionBusyId, setActionBusyId] = useState<string | null>(null);

    // Listing form state (create or edit)
    const [showListingForm, setShowListingForm] = useState(false);
    const [editingListingId, setEditingListingId] = useState<string | null>(null);
    const [listingForm, setListingForm] = useState<ListingFormState>(() =>
        makeEmptyListing(initialPandit.city || PANDIT_CITIES[0], initialPandit.languages || [])
    );
    const [savingListing, setSavingListing] = useState(false);

    // Profile form state
    const [pName, setPName] = useState(initialPandit.name || "");
    const [pPhone, setPPhone] = useState(initialPandit.phone || "");
    const [pCity, setPCity] = useState(initialPandit.city || PANDIT_CITIES[0]);
    const [pExp, setPExp] = useState(String(initialPandit.experience_years ?? 0));
    const [pLanguages, setPLanguages] = useState<string[]>(initialPandit.languages || []);
    const [pSpecialties, setPSpecialties] = useState((initialPandit.specialties || []).join(", "));
    const [pBio, setPBio] = useState(initialPandit.bio || "");
    const [pSlots, setPSlots] = useState<string[]>(initialPandit.available_slots || []);
    const [pPhotoUrl, setPPhotoUrl] = useState(initialPandit.photo_url || "");
    const [pUpiId, setPUpiId] = useState(initialPandit.upi_id || "");
    const [savingProfile, setSavingProfile] = useState(false);

    const flash = useCallback((type: "success" | "error" | "info", text: string) => {
        setBannerMsg({ type, text });
    }, []);

    const loadListings = useCallback(async () => {
        setListingsLoading(true);
        try {
            const res = await fetch("/api/pandit/listings", { cache: "no-store" });
            const data = (await res.json().catch(() => ({}))) as { listings?: PanditListing[]; error?: string };
            if (res.ok && Array.isArray(data.listings)) {
                setListings(data.listings);
            } else if (data.error && res.status !== 503) {
                flash("error", data.error);
            }
        } catch {
            // Keep existing list on transient errors.
        } finally {
            setListingsLoading(false);
        }
    }, [flash]);

    const loadBookings = useCallback(async () => {
        setBookingsLoading(true);
        try {
            const res = await fetch("/api/pandit/bookings", { cache: "no-store" });
            const data = (await res.json().catch(() => ({}))) as {
                assigned?: BookingRow[];
                openRequests?: BookingRow[];
                stats?: BookingStats;
            };
            if (res.ok) {
                setAssigned(Array.isArray(data.assigned) ? data.assigned : []);
                setOpenRequests(Array.isArray(data.openRequests) ? data.openRequests : []);
                if (data.stats) setStats(data.stats);
            }
        } catch {
            // Ignore transient fetch failure.
        } finally {
            setBookingsLoading(false);
        }
    }, []);

    useEffect(() => {
        loadListings();
        loadBookings();
    }, [loadListings, loadBookings]);

    const completedBookings = useMemo(() => {
        return assigned.filter(
            (b) => b.tracking_stage === "completed" || b.status === "done"
        );
    }, [assigned]);

    const openCreateListing = () => {
        setEditingListingId(null);
        setListingForm(makeEmptyListing(pandit.city || PANDIT_CITIES[0], pandit.languages || []));
        setShowListingForm(true);
    };

    const openEditListing = (item: PanditListing) => {
        setEditingListingId(item.id);
        setListingForm({
            kind: item.kind,
            title: item.title,
            category: item.category || "",
            descr: item.descr || "",
            city: item.city || pandit.city || PANDIT_CITIES[0],
            templeSlug: item.temple_slug || FALLBACK_TEMPLES[0]?.slug || "",
            duration: item.duration || "",
            priceRupees: String(Math.round((item.price_paise || 0) / 100)),
            languages: Array.isArray(item.languages) ? item.languages : [],
            samagriIncluded: Boolean(item.samagri_included),
            prasadAvailable: Boolean(item.prasad_available),
            prasadFeeRupees: String(Math.round((item.prasad_fee_paise || 0) / 100)),
            includes: Array.isArray(item.includes) ? item.includes.join("\n") : "",
            excludes: Array.isArray(item.excludes) ? item.excludes.join("\n") : "",
            cancellationPolicy: item.cancellation_policy || ""
        });
        setShowListingForm(true);
        setBannerMsg(null);
    };

    const handleSaveListing = async (e: FormEvent) => {
        e.preventDefault();
        setBannerMsg(null);

        const priceRupeesNum = Math.max(0, Number.parseFloat(listingForm.priceRupees) || 0);
        const prasadRupeesNum = Math.max(0, Number.parseFloat(listingForm.prasadFeeRupees) || 0);

        const payload = {
            kind: listingForm.kind,
            title: listingForm.title.trim(),
            category: listingForm.category.trim(),
            descr: listingForm.descr.trim(),
            city: listingForm.city.trim(),
            templeSlug: listingForm.kind === "online_puja" ? listingForm.templeSlug : "",
            duration: listingForm.duration.trim(),
            pricePaise: Math.round(priceRupeesNum * 100),
            languages: listingForm.languages,
            samagriIncluded: listingForm.samagriIncluded,
            prasadAvailable: listingForm.prasadAvailable,
            prasadFeePaise: listingForm.prasadAvailable ? Math.round(prasadRupeesNum * 100) : 0,
            includes: splitLinesOrCommas(listingForm.includes),
            excludes: splitLinesOrCommas(listingForm.excludes),
            cancellationPolicy: listingForm.cancellationPolicy.trim()
        };

        if (payload.title.length < 2) {
            flash("error", tr("Service title must be at least 2 characters."));
            return;
        }

        setSavingListing(true);
        try {
            const url = editingListingId
                ? `/api/pandit/listings/${encodeURIComponent(editingListingId)}`
                : "/api/pandit/listings";
            const res = await fetch(url, {
                method: editingListingId ? "PATCH" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            const data = (await res.json().catch(() => ({}))) as { error?: string };
            if (!res.ok) {
                flash("error", data.error || tr("Could not save service listing."));
                return;
            }
            flash(
                "success",
                editingListingId
                    ? tr("Service updated and sent back for Superadmin approval.")
                    : tr("Service created and submitted for Superadmin approval.")
            );
            setShowListingForm(false);
            setEditingListingId(null);
            await loadListings();
        } catch {
            flash("error", tr("Network error while saving service listing."));
        } finally {
            setSavingListing(false);
        }
    };

    const handleDeleteListing = async (item: PanditListing) => {
        if (!window.confirm(tr("Delete service \"{title}\"?", { title: item.title }))) return;
        setActionBusyId(item.id);
        setBannerMsg(null);
        try {
            const res = await fetch(`/api/pandit/listings/${encodeURIComponent(item.id)}`, {
                method: "DELETE"
            });
            const data = (await res.json().catch(() => ({}))) as { error?: string };
            if (!res.ok) {
                flash("error", data.error || tr("Could not delete service."));
                return;
            }
            setListings((prev) => prev.filter((l) => l.id !== item.id));
            flash("success", tr("Service deleted."));
        } catch {
            flash("error", tr("Network error while deleting service."));
        } finally {
            setActionBusyId(null);
        }
    };

    const handleBookingAction = async (
        bookingId: string,
        action: "accept" | "reject" | "schedule" | "complete"
    ) => {
        setActionBusyId(bookingId);
        setBannerMsg(null);
        try {
            const res = await fetch("/api/pandit/bookings", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ bookingId, action })
            });
            const data = (await res.json().catch(() => ({}))) as { error?: string };
            if (!res.ok) {
                flash("error", data.error || tr("Could not update booking status."));
                return;
            }
            const labels: Record<typeof action, string> = {
                accept: "Booking accepted!",
                reject: "Booking declined and released back to queue.",
                schedule: "Booking marked as scheduled.",
                complete: "Booking marked as completed! Earnings updated."
            };
            flash("success", tr(labels[action]));
            await loadBookings();
        } catch {
            flash("error", tr("Network error while updating booking."));
        } finally {
            setActionBusyId(null);
        }
    };

    const handleSaveProfile = async (e: FormEvent) => {
        e.preventDefault();
        setSavingProfile(true);
        setBannerMsg(null);
        try {
            const res = await fetch("/api/pandit/profile", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: pName.trim(),
                    phone: pPhone.trim(),
                    city: pCity.trim(),
                    experienceYears: Math.min(80, Math.max(0, Number.parseInt(pExp, 10) || 0)),
                    languages: pLanguages,
                    specialties: splitLinesOrCommas(pSpecialties),
                    bio: pBio.trim(),
                    availableSlots: pSlots,
                    photoUrl: pPhotoUrl.trim() || null,
                    upiId: pUpiId.trim() || null
                })
            });
            const data = (await res.json().catch(() => ({}))) as { pandit?: PanditProfile; error?: string };
            if (!res.ok) {
                flash("error", data.error || tr("Could not update profile."));
                return;
            }
            if (data.pandit) setPandit(data.pandit);
            flash("success", tr("Profile & availability saved successfully."));
        } catch {
            flash("error", tr("Network error while saving profile."));
        } finally {
            setSavingProfile(false);
        }
    };

    const toggleListItem = (list: string[], value: string, setter: (next: string[]) => void) => {
        setter(list.includes(value) ? list.filter((i) => i !== value) : [...list, value]);
    };

    const profileStatus = approvalBadgeMeta(pandit.approval_status);

    return (
        <div className="pp-page">
            <SubNavbar>
                <li>
                    <Link className="nav-link" href="/pandit-booking">
                        <i className="fas fa-praying-hands" aria-hidden="true"></i> {tr("Live Pandit Page")}
                    </Link>
                </li>
                <li>
                    <Link className="nav-link" href="/online-puja">
                        <i className="fas fa-gopuram" aria-hidden="true"></i> {tr("Online Puja Page")}
                    </Link>
                </li>
                <li>
                    <form action={panditLogout} className="pp-logout-form">
                        <input type="hidden" name="lang" value={lang} />
                        <button
                            type="submit"
                            className="nav-link pp-logout-btn"
                        >
                            <i className="fas fa-sign-out-alt" aria-hidden="true"></i> {tr("Logout")}
                        </button>
                    </form>
                </li>
            </SubNavbar>

            <div className="pp-container">
                {/* Dashboard Header */}
                <header className="pp-dash-head">
                    <div>
                        <span className={`pp-pill ${profileStatus.cls}`}>
                            <i className={profileStatus.icon} aria-hidden="true"></i>
                            {tr(profileStatus.label)}
                        </span>
                        <h1 className="pp-dash-title">{pandit.name}</h1>
                        <div className="pp-dash-meta">
                            {pandit.city && (
                                <span>
                                    <i className="fas fa-location-dot" aria-hidden="true"></i>
                                    {pandit.city}
                                </span>
                            )}
                            {pandit.phone && (
                                <span>
                                    <i className="fas fa-phone" aria-hidden="true"></i>
                                    {pandit.phone}
                                </span>
                            )}
                            {pandit.experience_years != null && (
                                <span>
                                    <i className="fas fa-award" aria-hidden="true"></i>
                                    {pandit.experience_years} {tr("yrs exp")}
                                </span>
                            )}
                        </div>
                    </div>
                    <div className="pp-dash-actions">
                        <button
                            type="button"
                            className="pp-btn-primary"
                            onClick={() => {
                                setTab("services");
                                openCreateListing();
                            }}
                        >
                            <i className="fas fa-plus" aria-hidden="true"></i>
                            {tr("Add New Service")}
                        </button>
                        <button
                            type="button"
                            className="pp-btn-ghost"
                            onClick={() => {
                                loadListings();
                                loadBookings();
                            }}
                        >
                            <i className="fas fa-rotate" aria-hidden="true"></i>
                            {tr("Refresh")}
                        </button>
                    </div>
                </header>

                {/* Approval Status Banner */}
                {pandit.approval_status === "pending" && (
                    <div className="pp-banner is-pending" role="status">
                        <i className="fas fa-hourglass-half" aria-hidden="true"></i>
                        <div>
                            <strong>{tr("Account Waiting for Superadmin Approval")}</strong>
                            <span>
                                {tr(
                                    "You can add your home & online puja services and configure availability right now. Once our Superadmin approves your profile and listings, they will go live automatically."
                                )}
                            </span>
                        </div>
                    </div>
                )}
                {pandit.approval_status === "approved" && (
                    <div className="pp-banner is-approved" role="status">
                        <i className="fas fa-circle-check" aria-hidden="true"></i>
                        <div>
                            <strong>{tr("Verified & Live on Marketplace")}</strong>
                            <span>
                                {tr(
                                    "Your profile is approved. Approved service listings are live on /pandit-booking and /online-puja, and you can accept open booking requests."
                                )}
                            </span>
                        </div>
                    </div>
                )}
                {(pandit.approval_status === "rejected" || pandit.approval_status === "suspended") && (
                    <div className={`pp-banner is-${pandit.approval_status}`} role="alert">
                        <i className="fas fa-triangle-exclamation" aria-hidden="true"></i>
                        <div>
                            <strong>
                                {pandit.approval_status === "rejected"
                                    ? tr("Profile Review Rejected")
                                    : tr("Account Suspended")}
                            </strong>
                            <span>
                                {pandit.rejection_reason
                                    ? `${tr("Reason:")} ${pandit.rejection_reason}`
                                    : tr("Please review your profile details or contact support for re-verification.")}
                            </span>
                        </div>
                    </div>
                )}

                {bannerMsg && (
                    <div
                        className={`pp-alert is-${bannerMsg.type}`}
                        role={bannerMsg.type === "error" ? "alert" : "status"}
                    >
                        <i
                            className={
                                bannerMsg.type === "error"
                                    ? "fas fa-circle-exclamation"
                                    : bannerMsg.type === "success"
                                        ? "fas fa-circle-check"
                                        : "fas fa-circle-info"
                            }
                            aria-hidden="true"
                        ></i>
                        <span className="pp-banner-text">{bannerMsg.text}</span>
                        <button
                            type="button"
                            onClick={() => setBannerMsg(null)}
                            aria-label={tr("Dismiss")}
                            className="pp-banner-dismiss"
                        >
                            <i className="fas fa-times" aria-hidden="true"></i>
                        </button>
                    </div>
                )}

                {/* KPI Grid */}
                <section className="pp-kpi-grid" aria-label={tr("Booking and earnings summary")}>
                    <div className="pp-kpi">
                        <div className="pp-kpi-label">{tr("Total Bookings")}</div>
                        <div className="pp-kpi-val">{stats.total}</div>
                    </div>
                    <div className="pp-kpi">
                        <div className="pp-kpi-label">{tr("New / Pending")}</div>
                        <div className="pp-kpi-val is-gold">{stats.pending}</div>
                    </div>
                    <div className="pp-kpi">
                        <div className="pp-kpi-label">{tr("Accepted")}</div>
                        <div className="pp-kpi-val">{stats.accepted}</div>
                    </div>
                    <div className="pp-kpi">
                        <div className="pp-kpi-label">{tr("Scheduled")}</div>
                        <div className="pp-kpi-val">{stats.scheduled}</div>
                    </div>
                    <div className="pp-kpi">
                        <div className="pp-kpi-label">{tr("Completed")}</div>
                        <div className="pp-kpi-val is-green">{stats.completed}</div>
                    </div>
                    <div className="pp-kpi">
                        <div className="pp-kpi-label">{tr("Gross Revenue")}</div>
                        <div className="pp-kpi-val">{formatINR(stats.grossPaise, locale)}</div>
                    </div>
                    <div className="pp-kpi">
                        <div className="pp-kpi-label">{tr("Commission (15%)")}</div>
                        <div className="pp-kpi-val is-accent">{formatINR(stats.commissionPaise, locale)}</div>
                    </div>
                    <div className="pp-kpi">
                        <div className="pp-kpi-label">{tr("Net Payable")}</div>
                        <div className="pp-kpi-val is-green">{formatINR(stats.netPayablePaise, locale)}</div>
                    </div>
                </section>

                {/* Navigation Tabs */}
                <div className="pp-tabs" role="tablist" aria-label={tr("Dashboard sections")}>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={tab === "services"}
                        className={`pp-tab-btn${tab === "services" ? " is-active" : ""}`}
                        onClick={() => setTab("services")}
                    >
                        <i className="fas fa-list-check" aria-hidden="true"></i>
                        {tr("My Services")}
                        <span className="pp-tab-count">{listings.length}</span>
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={tab === "bookings"}
                        className={`pp-tab-btn${tab === "bookings" ? " is-active" : ""}`}
                        onClick={() => setTab("bookings")}
                    >
                        <i className="fas fa-calendar-check" aria-hidden="true"></i>
                        {tr("Bookings")}
                        <span className="pp-tab-count">{assigned.length + openRequests.length}</span>
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={tab === "profile"}
                        className={`pp-tab-btn${tab === "profile" ? " is-active" : ""}`}
                        onClick={() => setTab("profile")}
                    >
                        <i className="fas fa-user-pen" aria-hidden="true"></i>
                        {tr("Profile & Availability")}
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={tab === "earnings"}
                        className={`pp-tab-btn${tab === "earnings" ? " is-active" : ""}`}
                        onClick={() => setTab("earnings")}
                    >
                        <i className="fas fa-indian-rupee-sign" aria-hidden="true"></i>
                        {tr("Earnings")}
                    </button>
                </div>

                {/* Main Tab Content */}
                <div className="pp-card">
                    {/* TAB 1: MY SERVICES */}
                    {tab === "services" && (
                        <div>
                            <div className="pp-sec-head">
                                <div>
                                    <h2>
                                        <i className="fas fa-fire" aria-hidden="true"></i>
                                        {tr("My Service Listings")}
                                    </h2>
                                    <p className="pp-hint pp-hint--tight">
                                        {tr(
                                            "Create Pandit Puja (home visit) or Online Temple Puja listings. Editing a listing sends it back for Superadmin review."
                                        )}
                                    </p>
                                </div>
                                {!showListingForm && (
                                    <button type="button" className="pp-btn-primary pp-btn-sm" onClick={openCreateListing}>
                                        <i className="fas fa-plus" aria-hidden="true"></i>
                                        {tr("Add Service")}
                                    </button>
                                )}
                            </div>

                            {showListingForm && (
                                <form className="pp-editor-box pp-form" onSubmit={handleSaveListing}>
                                    <div className="pp-sec-head pp-sec-head--flush">
                                        <h3>
                                            <i className={editingListingId ? "fas fa-pen" : "fas fa-plus-circle"} aria-hidden="true"></i>
                                            {editingListingId ? tr("Edit Service Listing") : tr("Create New Service Listing")}
                                        </h3>
                                        <button
                                            type="button"
                                            className="pp-btn-ghost pp-btn-sm"
                                            onClick={() => {
                                                setShowListingForm(false);
                                                setEditingListingId(null);
                                            }}
                                        >
                                            {tr("Cancel")}
                                        </button>
                                    </div>

                                    <div className="pp-grid-2">
                                        <div className="pp-field">
                                            <label htmlFor="ls-kind">{tr("Service Type")} *</label>
                                            <select
                                                id="ls-kind"
                                                value={listingForm.kind}
                                                onChange={(e) =>
                                                    setListingForm((prev) => ({
                                                        ...prev,
                                                        kind: e.target.value as "pandit_puja" | "online_puja"
                                                    }))
                                                }
                                            >
                                                <option value="pandit_puja">{tr("Pandit Puja (Home / Venue Visit)")}</option>
                                                <option value="online_puja">{tr("Online Puja / Temple Sankalp")}</option>
                                            </select>
                                        </div>
                                        <div className="pp-field">
                                            <label htmlFor="ls-title">{tr("Service Title")} *</label>
                                            <input
                                                id="ls-title"
                                                type="text"
                                                required
                                                minLength={2}
                                                value={listingForm.title}
                                                onChange={(e) => setListingForm((p) => ({ ...p, title: e.target.value }))}
                                                placeholder={tr("e.g. Griha Pravesh with Vastu Shanti")}
                                            />
                                        </div>
                                    </div>

                                    <div className="pp-grid-3">
                                        <div className="pp-field">
                                            <label htmlFor="ls-category">{tr("Category tag")}</label>
                                            <input
                                                id="ls-category"
                                                type="text"
                                                list="ls-category-options"
                                                maxLength={60}
                                                value={listingForm.category}
                                                onChange={(e) => setListingForm((p) => ({ ...p, category: e.target.value }))}
                                                placeholder={tr("e.g. Home & Vastu, Vivah Sanskar")}
                                            />
                                            <datalist id="ls-category-options">
                                                {LISTING_CATEGORY_SUGGESTIONS.map((c) => (
                                                    <option key={c} value={c} />
                                                ))}
                                            </datalist>
                                        </div>
                                        <div className="pp-field">
                                            <label htmlFor="ls-city">{tr("City")}</label>
                                            <select
                                                id="ls-city"
                                                value={listingForm.city}
                                                onChange={(e) => setListingForm((p) => ({ ...p, city: e.target.value }))}
                                            >
                                                {PANDIT_CITIES.map((c) => (
                                                    <option key={c} value={c}>
                                                        {c}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        {listingForm.kind === "online_puja" && (
                                            <div className="pp-field">
                                                <label htmlFor="ls-temple">{tr("Temple")}</label>
                                                <select
                                                    id="ls-temple"
                                                    value={listingForm.templeSlug}
                                                    onChange={(e) =>
                                                        setListingForm((p) => ({ ...p, templeSlug: e.target.value }))
                                                    }
                                                >
                                                    {FALLBACK_TEMPLES.map((t) => (
                                                        <option key={t.slug} value={t.slug}>
                                                            {t.name} ({t.city})
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        )}
                                        <div className="pp-field">
                                            <label htmlFor="ls-price">{tr("Price (₹)")} *</label>
                                            <input
                                                id="ls-price"
                                                type="number"
                                                min={0}
                                                step={1}
                                                required
                                                value={listingForm.priceRupees}
                                                onChange={(e) =>
                                                    setListingForm((p) => ({ ...p, priceRupees: e.target.value }))
                                                }
                                            />
                                        </div>
                                        <div className="pp-field">
                                            <label htmlFor="ls-duration">{tr("Duration")}</label>
                                            <input
                                                id="ls-duration"
                                                type="text"
                                                value={listingForm.duration}
                                                onChange={(e) => setListingForm((p) => ({ ...p, duration: e.target.value }))}
                                                placeholder="e.g. 2 - 2.5 hours"
                                            />
                                        </div>
                                    </div>

                                    <div className="pp-field">
                                        <label htmlFor="ls-descr">{tr("Description")}</label>
                                        <textarea
                                            id="ls-descr"
                                            value={listingForm.descr}
                                            onChange={(e) => setListingForm((p) => ({ ...p, descr: e.target.value }))}
                                            placeholder={tr("Explain the ritual vidhi, Vedic chanting, and benefits...")}
                                        />
                                    </div>

                                    <div className="pp-field">
                                        <label>{tr("Languages Offered")}</label>
                                        <div className="pp-chips">
                                            {PREFERRED_LANGUAGES.map((language) => {
                                                const selected = listingForm.languages.includes(language);
                                                return (
                                                    <button
                                                        key={language}
                                                        type="button"
                                                        className={`pp-chip${selected ? " is-selected" : ""}`}
                                                        onClick={() =>
                                                            setListingForm((p) => ({
                                                                ...p,
                                                                languages: p.languages.includes(language)
                                                                    ? p.languages.filter((l) => l !== language)
                                                                    : [...p.languages, language]
                                                            }))
                                                        }
                                                    >
                                                        {selected && <i className="fas fa-check" aria-hidden="true"></i>}
                                                        {language}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <div className="pp-checkbox-row">
                                        <label className="pp-checkbox">
                                            <input
                                                type="checkbox"
                                                checked={listingForm.samagriIncluded}
                                                onChange={(e) =>
                                                    setListingForm((p) => ({ ...p, samagriIncluded: e.target.checked }))
                                                }
                                            />
                                            <span>{tr("Puja Samagri Included")}</span>
                                        </label>
                                        <label className="pp-checkbox">
                                            <input
                                                type="checkbox"
                                                checked={listingForm.prasadAvailable}
                                                onChange={(e) =>
                                                    setListingForm((p) => ({ ...p, prasadAvailable: e.target.checked }))
                                                }
                                            />
                                            <span>{tr("Prasad Delivery Available")}</span>
                                        </label>
                                        {listingForm.prasadAvailable && (
                                            <div className="pp-field pp-field--narrow">
                                                <label htmlFor="ls-prasad-fee">{tr("Prasad Fee (₹)")}</label>
                                                <input
                                                    id="ls-prasad-fee"
                                                    type="number"
                                                    min={0}
                                                    step={1}
                                                    value={listingForm.prasadFeeRupees}
                                                    onChange={(e) =>
                                                        setListingForm((p) => ({
                                                            ...p,
                                                            prasadFeeRupees: e.target.value
                                                        }))
                                                    }
                                                />
                                            </div>
                                        )}
                                    </div>

                                    <div className="pp-grid-2">
                                        <div className="pp-field">
                                            <label htmlFor="ls-includes">{tr("Includes (comma or newline separated)")}</label>
                                            <textarea
                                                id="ls-includes"
                                                value={listingForm.includes}
                                                onChange={(e) => setListingForm((p) => ({ ...p, includes: e.target.value }))}
                                                placeholder={"Ganesh Puja\nKalash Sthapana\nAarti & Sankalp"}
                                            />
                                        </div>
                                        <div className="pp-field">
                                            <label htmlFor="ls-excludes">{tr("Excludes (comma or newline separated)")}</label>
                                            <textarea
                                                id="ls-excludes"
                                                value={listingForm.excludes}
                                                onChange={(e) => setListingForm((p) => ({ ...p, excludes: e.target.value }))}
                                                placeholder={"Fresh flowers & fruits\nSweets / Naivedya"}
                                            />
                                        </div>
                                    </div>

                                    <div className="pp-field">
                                        <label htmlFor="ls-cancel">{tr("Cancellation Policy")}</label>
                                        <input
                                            id="ls-cancel"
                                            type="text"
                                            value={listingForm.cancellationPolicy}
                                            onChange={(e) =>
                                                setListingForm((p) => ({ ...p, cancellationPolicy: e.target.value }))
                                            }
                                        />
                                    </div>

                                    <div className="pp-actions-row">
                                        <button type="submit" className="pp-btn-primary" disabled={savingListing}>
                                            <i
                                                className={savingListing ? "fas fa-spinner fa-spin" : "fas fa-save"}
                                                aria-hidden="true"
                                            ></i>
                                            {savingListing
                                                ? tr("Saving...")
                                                : editingListingId
                                                    ? tr("Save & Re-submit for Approval")
                                                    : tr("Submit Service for Approval")}
                                        </button>
                                        <button
                                            type="button"
                                            className="pp-btn-ghost"
                                            onClick={() => {
                                                setShowListingForm(false);
                                                setEditingListingId(null);
                                            }}
                                        >
                                            {tr("Cancel")}
                                        </button>
                                    </div>
                                </form>
                            )}

                            {listingsLoading ? (
                                <div className="pp-empty">
                                    <i className="fas fa-spinner fa-spin" aria-hidden="true"></i>
                                    {tr("Loading your services...")}
                                </div>
                            ) : listings.length === 0 ? (
                                <div className="pp-empty">
                                    <i className="fas fa-om" aria-hidden="true"></i>
                                    <p>{tr("No service listings yet. Click \"Add Service\" to publish your first puja.")}</p>
                                </div>
                            ) : (
                                <div className="pp-list-grid is-cols-2">
                                    {listings.map((item) => {
                                        const badge = approvalBadgeMeta(item.approval_status);
                                        return (
                                            <article key={item.id} className="pp-item-card">
                                                <div className="pp-item-top">
                                                    <span className="pp-pill is-neutral">
                                                        <i
                                                            className={
                                                                item.kind === "online_puja"
                                                                    ? "fas fa-gopuram"
                                                                    : "fas fa-house-user"
                                                            }
                                                            aria-hidden="true"
                                                        ></i>
                                                        {item.kind === "online_puja" ? tr("Online Puja") : tr("Pandit Puja")}
                                                    </span>
                                                    <span className={`pp-pill ${badge.cls}`}>
                                                        <i className={badge.icon} aria-hidden="true"></i>
                                                        {tr(badge.label)}
                                                    </span>
                                                </div>

                                                <h3 className="pp-item-title">{item.title}</h3>
                                                {item.descr && <p className="pp-item-desc">{item.descr}</p>}

                                                {item.approval_status === "rejected" && item.rejection_reason && (
                                                    <div className="pp-alert is-error pp-alert--flush">
                                                        <i className="fas fa-circle-info" aria-hidden="true"></i>
                                                        <span>
                                                            <strong>{tr("Rejection reason:")}</strong> {item.rejection_reason}
                                                        </span>
                                                    </div>
                                                )}

                                                <div className="pp-meta-row">
                                                    <span>
                                                        <i className="fas fa-indian-rupee-sign" aria-hidden="true"></i>
                                                        <strong>{formatINR(item.price_paise, locale)}</strong>
                                                    </span>
                                                    {item.duration && (
                                                        <span>
                                                            <i className="fas fa-clock" aria-hidden="true"></i>
                                                            {item.duration}
                                                        </span>
                                                    )}
                                                    {(item.temple_slug || item.city) && (
                                                        <span>
                                                            <i className="fas fa-location-dot" aria-hidden="true"></i>
                                                            {item.temple_slug
                                                                ? item.temple_slug.replace(/-/g, " ")
                                                                : item.city}
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="pp-meta-row">
                                                    {item.samagri_included && (
                                                        <span className="pp-pill is-approved">
                                                            <i className="fas fa-box-open" aria-hidden="true"></i>
                                                            {tr("Samagri Included")}
                                                        </span>
                                                    )}
                                                    {item.prasad_available && (
                                                        <span className="pp-pill is-pending">
                                                            <i className="fas fa-gift" aria-hidden="true"></i>
                                                            {tr("Prasad")} (+{formatINR(item.prasad_fee_paise, locale)})
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="pp-action-row">
                                                    <button
                                                        type="button"
                                                        className="pp-btn-ghost pp-btn-sm"
                                                        onClick={() => openEditListing(item)}
                                                    >
                                                        <i className="fas fa-pen" aria-hidden="true"></i>
                                                        {tr("Edit")}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="pp-btn-danger pp-btn-sm"
                                                        disabled={actionBusyId === item.id}
                                                        onClick={() => handleDeleteListing(item)}
                                                    >
                                                        <i className="fas fa-trash" aria-hidden="true"></i>
                                                        {tr("Delete")}
                                                    </button>
                                                </div>
                                            </article>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}

                    {/* TAB 2: BOOKINGS */}
                    {tab === "bookings" && (
                        <div className="pp-stack-lg">
                            {/* Open Requests */}
                            <section>
                                <div className="pp-sec-head">
                                    <div>
                                        <h2>
                                            <i className="fas fa-bolt" aria-hidden="true"></i>
                                            {tr("Open Requests")} ({openRequests.length})
                                        </h2>
                                        <p className="pp-hint pp-hint--tight">
                                            {pandit.approval_status === "approved"
                                                ? tr("Unassigned customer requests matching your city or online pujas. Accept to claim.")
                                                : tr("Open requests become available once your Pandit profile is approved by Superadmin.")}
                                        </p>
                                    </div>
                                </div>

                                {bookingsLoading ? (
                                    <div className="pp-empty">
                                        <i className="fas fa-spinner fa-spin" aria-hidden="true"></i>
                                        {tr("Loading bookings...")}
                                    </div>
                                ) : openRequests.length === 0 ? (
                                    <div className="pp-empty">
                                        <i className="fas fa-inbox" aria-hidden="true"></i>
                                        {tr("No open booking requests right now.")}
                                    </div>
                                ) : (
                                    <div className="pp-list-grid is-cols-2">
                                        {openRequests.map((b) => (
                                            <article key={b.id} className="pp-item-card">
                                                <div className="pp-item-top">
                                                    <span className="pp-pill is-pending">
                                                        <i className="fas fa-sparkles" aria-hidden="true"></i>
                                                        {b.booking_kind === "online_puja"
                                                            ? tr("Online Puja Request")
                                                            : tr("Pandit Booking Request")}
                                                    </span>
                                                    {b.amount_paise != null && b.amount_paise > 0 && (
                                                        <strong className="pp-gold">
                                                            {formatINR(b.amount_paise, locale)}
                                                        </strong>
                                                    )}
                                                </div>
                                                <h3 className="pp-item-title">{b.pooja_type || tr("Puja Service")}</h3>
                                                <div className="pp-detail-box">
                                                    {b.pooja_date && (
                                                        <div>
                                                            <strong>{tr("Date:")}</strong> {b.pooja_date}
                                                            {b.time_slot ? ` • ${b.time_slot}` : ""}
                                                        </div>
                                                    )}
                                                    {b.city && (
                                                        <div>
                                                            <strong>{tr("City:")}</strong> {b.city}
                                                        </div>
                                                    )}
                                                    {b.preferred_language && (
                                                        <div>
                                                            <strong>{tr("Language:")}</strong> {b.preferred_language}
                                                        </div>
                                                    )}
                                                    {b.gotra && (
                                                        <div>
                                                            <strong>{tr("Gotra:")}</strong> {b.gotra}
                                                        </div>
                                                    )}
                                                    {b.sankalp_details && (
                                                        <div>
                                                            <strong>{tr("Sankalp:")}</strong> {b.sankalp_details}
                                                        </div>
                                                    )}
                                                    {b.address && (
                                                        <div>
                                                            <strong>{tr("Address:")}</strong> {b.address}
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="pp-action-row">
                                                    <button
                                                        type="button"
                                                        className="pp-btn-success"
                                                        disabled={actionBusyId === b.id}
                                                        onClick={() => handleBookingAction(b.id, "accept")}
                                                    >
                                                        <i className="fas fa-check" aria-hidden="true"></i>
                                                        {actionBusyId === b.id ? tr("Claiming...") : tr("Accept / Claim")}
                                                    </button>
                                                </div>
                                            </article>
                                        ))}
                                    </div>
                                )}
                            </section>

                            {/* My Assigned Bookings */}
                            <section>
                                <div className="pp-sec-head">
                                    <h2>
                                        <i className="fas fa-calendar-check" aria-hidden="true"></i>
                                        {tr("My Assigned Bookings")} ({assigned.length})
                                    </h2>
                                </div>

                                {bookingsLoading ? (
                                    <div className="pp-empty">
                                        <i className="fas fa-spinner fa-spin" aria-hidden="true"></i>
                                        {tr("Loading assigned bookings...")}
                                    </div>
                                ) : assigned.length === 0 ? (
                                    <div className="pp-empty">
                                        <i className="fas fa-calendar-xmark" aria-hidden="true"></i>
                                        {tr("No assigned bookings yet.")}
                                    </div>
                                ) : (
                                    <div className="pp-list-grid is-cols-2">
                                        {assigned.map((b) => {
                                            const pill = bookingStatusPill(b);
                                            const customerName = b.devotee_name || b.full_name || "Customer";
                                            const isCompleted =
                                                b.tracking_stage === "completed" || b.status === "done";
                                            const isScheduled = b.tracking_stage === "scheduled";
                                            const isAccepted =
                                                b.tracking_stage === "accepted" || b.status === "confirmed";
                                            const isNew = !isAccepted && !isScheduled && !isCompleted && b.status !== "cancelled";
                                            const waText = `Namaste ${customerName}, this is ${pandit.name} regarding your ${b.pooja_type || "puja"} booking${b.pooja_date ? ` on ${b.pooja_date}` : ""}.`;
                                            return (
                                                <article key={b.id} className="pp-item-card">
                                                    <div className="pp-item-top">
                                                        <span className={`pp-pill ${pill.cls}`}>{tr(pill.label)}</span>
                                                        {b.amount_paise != null && b.amount_paise > 0 && (
                                                            <strong className="pp-gold">
                                                                {formatINR(b.amount_paise, locale)}
                                                            </strong>
                                                        )}
                                                    </div>

                                                    <h3 className="pp-item-title">{b.pooja_type || tr("Puja Service")}</h3>
                                                    <div className="pp-meta-row">
                                                        <span>
                                                            <i className="fas fa-user" aria-hidden="true"></i>
                                                            {customerName}
                                                        </span>
                                                        {b.phone && (
                                                            <a
                                                                href={`tel:${b.phone}`}
                                                                className="pp-gold-link"
                                                            >
                                                                <i className="fas fa-phone" aria-hidden="true"></i>
                                                                {b.phone}
                                                            </a>
                                                        )}
                                                    </div>

                                                    <div className="pp-detail-box">
                                                        {b.pooja_date && (
                                                            <div>
                                                                <strong>{tr("Date & Slot:")}</strong> {b.pooja_date}
                                                                {b.time_slot ? ` • ${b.time_slot}` : ""}
                                                            </div>
                                                        )}
                                                        {b.city && (
                                                            <div>
                                                                <strong>{tr("City:")}</strong> {b.city}
                                                            </div>
                                                        )}
                                                        {b.address && (
                                                            <div>
                                                                <strong>{tr("Address:")}</strong> {b.address}
                                                            </div>
                                                        )}
                                                        {b.preferred_language && (
                                                            <div>
                                                                <strong>{tr("Language:")}</strong> {b.preferred_language}
                                                            </div>
                                                        )}
                                                        {b.gotra && (
                                                            <div>
                                                                <strong>{tr("Gotra:")}</strong> {b.gotra}
                                                            </div>
                                                        )}
                                                        {b.sankalp_details && (
                                                            <div>
                                                                <strong>{tr("Sankalp:")}</strong> {b.sankalp_details}
                                                            </div>
                                                        )}
                                                        {b.samagri_needed != null && (
                                                            <div>
                                                                <strong>{tr("Samagri Needed:")}</strong>{" "}
                                                                {b.samagri_needed ? tr("Yes") : tr("No")}
                                                            </div>
                                                        )}
                                                        {b.prasad_needed != null && (
                                                            <div>
                                                                <strong>{tr("Prasad Needed:")}</strong>{" "}
                                                                {b.prasad_needed ? tr("Yes") : tr("No")}
                                                            </div>
                                                        )}
                                                        {b.special_instructions && (
                                                            <div>
                                                                <strong>{tr("Notes:")}</strong> {b.special_instructions}
                                                            </div>
                                                        )}
                                                    </div>

                                                    <div className="pp-action-row">
                                                        {isNew && (
                                                            <button
                                                                type="button"
                                                                className="pp-btn-success"
                                                                disabled={actionBusyId === b.id}
                                                                onClick={() => handleBookingAction(b.id, "accept")}
                                                            >
                                                                <i className="fas fa-check" aria-hidden="true"></i>
                                                                {tr("Accept")}
                                                            </button>
                                                        )}
                                                        {(isNew || isAccepted) && !isCompleted && (
                                                            <button
                                                                type="button"
                                                                className="pp-btn-danger"
                                                                disabled={actionBusyId === b.id}
                                                                onClick={() => handleBookingAction(b.id, "reject")}
                                                            >
                                                                <i className="fas fa-xmark" aria-hidden="true"></i>
                                                                {tr("Reject")}
                                                            </button>
                                                        )}
                                                        {isAccepted && !isScheduled && !isCompleted && (
                                                            <button
                                                                type="button"
                                                                className="pp-btn-ghost pp-btn-sm"
                                                                disabled={actionBusyId === b.id}
                                                                onClick={() => handleBookingAction(b.id, "schedule")}
                                                            >
                                                                <i className="fas fa-clock" aria-hidden="true"></i>
                                                                {tr("Mark Scheduled")}
                                                            </button>
                                                        )}
                                                        {(isAccepted || isScheduled) && !isCompleted && (
                                                            <button
                                                                type="button"
                                                                className="pp-btn-primary pp-btn-sm"
                                                                disabled={actionBusyId === b.id}
                                                                onClick={() => handleBookingAction(b.id, "complete")}
                                                            >
                                                                <i className="fas fa-flag-checkered" aria-hidden="true"></i>
                                                                {tr("Mark Completed")}
                                                            </button>
                                                        )}
                                                        {b.phone && (
                                                            <a
                                                                href={whatsappHref(b.phone, waText)}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="pp-btn-wa"
                                                            >
                                                                <i className="fab fa-whatsapp" aria-hidden="true"></i>
                                                                {tr("WhatsApp Customer")}
                                                            </a>
                                                        )}
                                                    </div>
                                                </article>
                                            );
                                        })}
                                    </div>
                                )}
                            </section>
                        </div>
                    )}

                    {/* TAB 3: PROFILE & AVAILABILITY */}
                    {tab === "profile" && (
                        <form className="pp-form" onSubmit={handleSaveProfile}>
                            <div className="pp-sec-head pp-sec-head--flush">
                                <h2>
                                    <i className="fas fa-user-pen" aria-hidden="true"></i>
                                    {tr("Profile & Availability")}
                                </h2>
                            </div>

                            <div className="pp-grid-2">
                                <div className="pp-field">
                                    <label htmlFor="pf-name">{tr("Full Name")} *</label>
                                    <input
                                        id="pf-name"
                                        type="text"
                                        required
                                        value={pName}
                                        onChange={(e) => setPName(e.target.value)}
                                    />
                                </div>
                                <div className="pp-field">
                                    <label htmlFor="pf-phone">{tr("Phone / WhatsApp")} *</label>
                                    <input
                                        id="pf-phone"
                                        type="tel"
                                        required
                                        value={pPhone}
                                        onChange={(e) => setPPhone(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="pp-grid-3">
                                <div className="pp-field">
                                    <label htmlFor="pf-city">{tr("City")} *</label>
                                    <select id="pf-city" value={pCity} onChange={(e) => setPCity(e.target.value)}>
                                        {PANDIT_CITIES.map((c) => (
                                            <option key={c} value={c}>
                                                {c}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="pp-field">
                                    <label htmlFor="pf-exp">{tr("Experience (Years)")}</label>
                                    <input
                                        id="pf-exp"
                                        type="number"
                                        min={0}
                                        max={80}
                                        value={pExp}
                                        onChange={(e) => setPExp(e.target.value)}
                                    />
                                </div>
                                <div className="pp-field">
                                    <label htmlFor="pf-upi">{tr("UPI ID (for Payouts)")}</label>
                                    <input
                                        id="pf-upi"
                                        type="text"
                                        value={pUpiId}
                                        onChange={(e) => setPUpiId(e.target.value)}
                                        placeholder="name@upi"
                                    />
                                </div>
                            </div>

                            <div className="pp-field">
                                <label>{tr("Languages Spoken")}</label>
                                <div className="pp-chips">
                                    {PREFERRED_LANGUAGES.map((language) => {
                                        const selected = pLanguages.includes(language);
                                        return (
                                            <button
                                                key={language}
                                                type="button"
                                                className={`pp-chip${selected ? " is-selected" : ""}`}
                                                onClick={() => toggleListItem(pLanguages, language, setPLanguages)}
                                            >
                                                {selected && <i className="fas fa-check" aria-hidden="true"></i>}
                                                {language}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="pp-field">
                                <label>{tr("Available Time Slots")}</label>
                                <div className="pp-chips">
                                    {TIME_SLOTS.map((slot) => {
                                        const selected = pSlots.includes(slot);
                                        return (
                                            <button
                                                key={slot}
                                                type="button"
                                                className={`pp-chip${selected ? " is-selected" : ""}`}
                                                onClick={() => toggleListItem(pSlots, slot, setPSlots)}
                                            >
                                                {selected && <i className="fas fa-clock" aria-hidden="true"></i>}
                                                {slot}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="pp-field">
                                <label htmlFor="pf-spec">{tr("Specialties (comma-separated)")}</label>
                                <input
                                    id="pf-spec"
                                    type="text"
                                    value={pSpecialties}
                                    onChange={(e) => setPSpecialties(e.target.value)}
                                    placeholder="Griha Pravesh, Rudrabhishek, Vastu Shanti"
                                />
                            </div>

                            <div className="pp-field">
                                <label htmlFor="pf-photo">{tr("Photo URL (Optional)")}</label>
                                <input
                                    id="pf-photo"
                                    type="url"
                                    value={pPhotoUrl}
                                    onChange={(e) => setPPhotoUrl(e.target.value)}
                                    placeholder="https://..."
                                />
                            </div>

                            <div className="pp-field">
                                <label htmlFor="pf-bio">{tr("Bio & Qualifications")}</label>
                                <textarea
                                    id="pf-bio"
                                    value={pBio}
                                    onChange={(e) => setPBio(e.target.value)}
                                />
                            </div>

                            <div>
                                <button type="submit" className="pp-btn-primary" disabled={savingProfile}>
                                    <i
                                        className={savingProfile ? "fas fa-spinner fa-spin" : "fas fa-save"}
                                        aria-hidden="true"
                                    ></i>
                                    {savingProfile ? tr("Saving Profile...") : tr("Save Profile & Availability")}
                                </button>
                            </div>
                        </form>
                    )}

                    {/* TAB 4: EARNINGS */}
                    {tab === "earnings" && (
                        <div>
                            <div className="pp-sec-head">
                                <div>
                                    <h2>
                                        <i className="fas fa-indian-rupee-sign" aria-hidden="true"></i>
                                        {tr("Earnings & Settlements")}
                                    </h2>
                                    <p className="pp-hint pp-hint--tight">
                                        {tr("Platform commission is 15%. Payouts are settled to your saved UPI ID:")}{" "}
                                        <strong>{pandit.upi_id || tr("Not set yet")}</strong>
                                    </p>
                                </div>
                            </div>

                            <div className="pp-kpi-grid pp-kpi-grid--wide">
                                <div className="pp-kpi">
                                    <div className="pp-kpi-label">{tr("Gross Completed")}</div>
                                    <div className="pp-kpi-val">{formatINR(stats.grossPaise, locale)}</div>
                                </div>
                                <div className="pp-kpi">
                                    <div className="pp-kpi-label">{tr("Platform Fee (15%)")}</div>
                                    <div className="pp-kpi-val is-accent">{formatINR(stats.commissionPaise, locale)}</div>
                                </div>
                                <div className="pp-kpi">
                                    <div className="pp-kpi-label">{tr("Net Payable")}</div>
                                    <div className="pp-kpi-val is-green">{formatINR(stats.netPayablePaise, locale)}</div>
                                </div>
                            </div>

                            {completedBookings.length === 0 ? (
                                <div className="pp-empty">
                                    <i className="fas fa-wallet" aria-hidden="true"></i>
                                    {tr("No completed bookings yet. Completed bookings will appear here with 15% commission breakdown.")}
                                </div>
                            ) : (
                                <div className="pp-table-wrap">
                                    <table className="pp-table">
                                        <thead>
                                            <tr>
                                                <th>{tr("Date")}</th>
                                                <th>{tr("Service")}</th>
                                                <th>{tr("Customer")}</th>
                                                <th>{tr("Gross ₹")}</th>
                                                <th>{tr("Commission (15%)")}</th>
                                                <th>{tr("Net Payable ₹")}</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {completedBookings.map((b) => {
                                                const gross = b.amount_paise ?? 0;
                                                const comm = Math.round(gross * 0.15);
                                                const net = gross - comm;
                                                return (
                                                    <tr key={b.id}>
                                                        <td>{b.pooja_date || (b.created_at ? b.created_at.slice(0, 10) : "-")}</td>
                                                        <td>
                                                            <strong>{b.pooja_type || tr("Puja")}</strong>
                                                        </td>
                                                        <td>{b.devotee_name || b.full_name || "-"}</td>
                                                        <td>{formatINR(gross, locale)}</td>
                                                        <td>{formatINR(comm, locale)}</td>
                                                        <td className="pp-cell-success">
                                                            {formatINR(net, locale)}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
