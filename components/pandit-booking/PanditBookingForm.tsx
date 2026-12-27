"use client";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { loginHref, readReturnSelection } from "@/lib/booking-return";
import Link from "@/components/LocalLink";
import { useLang } from "@/lib/lang";
import { payFor, type PayResult } from "@/lib/pay-client";
import { Lang, Tr, localeOf } from "@/lib/i18n/config";
import { useHomeContent, useSiteConfig } from "@/lib/site-config";
import { authCopy } from "@/lib/auth-copy";
import {
    PANDIT_CITIES,
    PANDIT_PUJA_SERVICES,
    PREFERRED_LANGUAGES,
    TIME_SLOTS,
    type PanditListItem,
    type PanditPujaService
} from "@/lib/pandit-booking-data";
import type { LivePanditListing } from "@/components/pandit-portal/ApprovedPanditListings";

type Props = {
    selectedPandit: PanditListItem | null;
    selectedListing?: LivePanditListing | null;
    onClearListing?: () => void;
    onClearPandit: () => void;
    onScrollToPandits: () => void;
    city: string;
    onCityChange: (value: string) => void;
    preferredLanguage: string;
    onPreferredLanguageChange: (value: string) => void;
    onBooked?: () => void;
};

type Confirmation = {
    id: string | null;
    reference: string | null;
    paymentState: PayResult | null;
    fullName: string;
    phone: string;
    poojaType: string;
    poojaDate: string;
    timeSlot: string;
    city: string;
    preferredLanguage: string;
    samagriNeeded: boolean;
    address: string;
    specialInstructions: string;
    panditName: string | null;
    pricePaise?: number;
};

function formatInr(paise: number, lang: Lang): string {
    const rupees = Math.round(paise / 100);
    return `₹${new Intl.NumberFormat(localeOf(lang)).format(rupees)}`;
}

function formatDateLabel(date: string, lang: Lang): string {
    if (!date) return "";
    return new Intl.DateTimeFormat(localeOf(lang), {
        day: "numeric",
        month: "long",
        year: "numeric"
    }).format(new Date(`${date}T00:00:00`));
}

function buildWhatsAppMessage(tr: Tr, lang: Lang, data: Confirmation): string {
    const ref = data.id ? data.id : tr("Pending");
    const lines = [
        tr("नमस्ते! मैंने पंडित बुकिंग रिक्वेस्ट भेजी है:"),
        "",
        `${tr("Booking Ref")}: ${ref}`,
        `${tr("Status")}: ${tr("Booking Requested")}`,
        `${tr("पूजा")}: ${tr(data.poojaType)}`,
        `${tr("Pandit")}: ${data.panditName ? tr(data.panditName) : tr("Auto-assign verified Pandit")}`,
        `${tr("नाम")}: ${data.fullName}`,
        `${tr("फोन")}: ${data.phone}`,
        `${tr("तारीख")}: ${formatDateLabel(data.poojaDate, lang)}`,
        `${tr("समय")}: ${data.timeSlot}`,
        `${tr("शहर")}: ${tr(data.city)}`,
        `${tr("भाषा")}: ${tr(data.preferredLanguage)}`,
        `${tr("पूजा सामग्री")}: ${data.samagriNeeded ? tr("Yes") : tr("No")}`,
        `${tr("पता")}: ${data.address}`
    ];
    if (data.pricePaise !== undefined) {
        lines.push(`${tr("Starting Price")}: ${formatInr(data.pricePaise, lang)}`);
    }
    if (data.specialInstructions) {
        lines.push(`${tr("Special Instructions")}: ${data.specialInstructions}`);
    }

    if (lang === "en") return lines.join("\n");

    lines.push(
        "",
        "---",
        "English summary: Pandit Booking Request",
        `Ref: ${ref}`,
        `Puja: ${data.poojaType}`,
        `Pandit: ${data.panditName ?? "Auto-assign verified Pandit"}`,
        `Name: ${data.fullName}`,
        `Phone: ${data.phone}`,
        `Date: ${formatDateLabel(data.poojaDate, "en")}`,
        `Slot: ${data.timeSlot}`,
        `City: ${data.city}`,
        `Language: ${data.preferredLanguage}`,
        `Samagri needed: ${data.samagriNeeded ? "Yes" : "No"}`,
        `Address: ${data.address}`
    );
    if (data.specialInstructions) lines.push(`Instructions: ${data.specialInstructions}`);
    return lines.join("\n");
}

export default function PanditBookingForm({
    selectedPandit,
    selectedListing,
    onClearListing,
    onClearPandit,
    onScrollToPandits,
    city,
    onCityChange,
    preferredLanguage,
    onPreferredLanguageChange,
    onBooked
}: Props) {
    const { lang, tr } = useLang();
    const { whatsapp } = useSiteConfig();
    const { pujas, sanskaarOptions } = useHomeContent();
    const copy = authCopy(lang, tr);

    // undefined while checking, null when logged out.
    const [user, setUser] = useState<{ name: string; phone: string } | null | undefined>(undefined);
    const [minDate, setMinDate] = useState("");

    const [fullName, setFullName] = useState("");
    const [phone, setPhone] = useState("");
    const [poojaType, setPoojaType] = useState(PANDIT_PUJA_SERVICES[0]?.name ?? "");
    const [poojaDate, setPoojaDate] = useState("");
    const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[1] ?? TIME_SLOTS[0] ?? "");
    const [address, setAddress] = useState("");
    const [samagriNeeded, setSamagriNeeded] = useState(true);
    const [specialInstructions, setSpecialInstructions] = useState("");

    // Restores the ritual, date and slot chosen before a login round trip (see loginHref).
    useEffect(() => {
        const saved = readReturnSelection(["service", "date", "slot"]);
        if (saved.service && (saved.service.startsWith("listing:") || PANDIT_PUJA_SERVICES.some((s) => s.name === saved.service))) setPoojaType(saved.service);
        if (saved.date && /^\d{4}-\d{2}-\d{2}$/.test(saved.date)) setPoojaDate(saved.date);
        if (saved.slot && (TIME_SLOTS as readonly string[]).includes(saved.slot)) setTimeSlot(saved.slot);
    }, []);

    const [locationStatus, setLocationStatus] = useState("");
    const [locating, setLocating] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState("");
    const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

    useEffect(() => {
        fetch("/api/auth/me")
            .then((r) => r.json())
            .then((d) => {
                const nextUser = d?.user ?? null;
                setUser(nextUser);
                if (nextUser) {
                    setFullName((prev) => prev || nextUser.name || "");
                    setPhone((prev) => prev || nextUser.phone || "");
                }
            })
            .catch(() => setUser(null));
    }, []);

    useEffect(() => {
        const now = new Date();
        const pad = (n: number) => String(n).padStart(2, "0");
        setMinDate(`${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`);
    }, []);

    // Pujas posted by pandits and approved by the super admin.
    const [liveListings, setLiveListings] = useState<LivePanditListing[]>([]);
    useEffect(() => {
        fetch("/api/pandit/live-listings?kind=pandit_puja")
            .then((r) => (r.ok ? r.json() : { listings: [] }))
            .then((d: { listings?: LivePanditListing[] }) => setLiveListings(Array.isArray(d.listings) ? d.listings : []))
            .catch(() => setLiveListings([]));
    }, []);

    // A listing picked from the cards above also becomes the dropdown value.
    useEffect(() => {
        if (selectedListing) setPoojaType(`listing:${selectedListing.id}`);
    }, [selectedListing]);

    const activeListing = liveListings.find((l) => poojaType === `listing:${l.id}`) ?? (poojaType.startsWith("listing:") ? selectedListing : null) ?? null;
    const pujaOptions = liveListings.filter((l) => !selectedPandit || l.panditId === selectedPandit.id);

    const selectedService: PanditPujaService | undefined = activeListing
        ? {
              name: activeListing.title,
              tag: activeListing.category,
              desc: activeListing.descr,
              duration: activeListing.duration,
              pricePaise: activeListing.pricePaise,
              samagriNote: activeListing.samagriIncluded ? tr("Samagri is included.") : tr("Samagri is not included."),
              includes: activeListing.includes,
              excludes: activeListing.excludes,
              cancellationPolicy: activeListing.cancellationPolicy
          }
        : PANDIT_PUJA_SERVICES.find((service) => service.name === poojaType);

    const extraHomePujas = useMemo(() => {
        const seen = new Set(PANDIT_PUJA_SERVICES.map((s) => s.name));
        return pujas.filter((card) => !seen.has(card.name));
    }, [pujas]);

    const extraSanskaars = useMemo(() => {
        const seen = new Set([
            ...PANDIT_PUJA_SERVICES.map((s) => s.name),
            ...pujas.map((p) => p.name)
        ]);
        return sanskaarOptions.filter(([value]) => !seen.has(value));
    }, [pujas, sanskaarOptions]);

    const getLocation = () => {
        if (locating) return;
        if (!navigator.geolocation) {
            setLocationStatus("Geolocator aapke browser mein support nahi karta.");
            return;
        }

        setLocationStatus("Location dhund rahe hain...");
        setLocating(true);

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const lat = position.coords.latitude;
                const lon = position.coords.longitude;

                try {
                    const response = await fetch(
                        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`
                    );
                    if (!response.ok) throw new Error(`reverse geocode ${response.status}`);
                    const data = await response.json();

                    if (data.display_name) {
                        setAddress(data.display_name);
                        setLocationStatus("Location mil gayi!");
                    } else {
                        setAddress(`Lat: ${lat}, Lon: ${lon}`);
                        setLocationStatus("Coordinates mil gaye hain.");
                    }
                } catch {
                    setLocationStatus("Address nikalne mein dikkat hui.");
                    setAddress(`Lat: ${lat}, Lon: ${lon}`);
                }

                setLocating(false);
            },
            (err) => {
                setLocationStatus(
                    err.code === err.PERMISSION_DENIED
                        ? "Permission nahi mili. Kripya manually dalein."
                        : "Location nahi mili. Kripya manually dalein."
                );
                setLocating(false);
            },
            { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
        );
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (submitting) return;
        setSubmitError("");
        setSubmitting(true);

        const trimmedName = fullName.trim();
        const trimmedPhone = phone.trim();
        const trimmedAddress = address.trim();
        const trimmedInstructions = specialInstructions.trim();

        const effectivePoojaType = activeListing ? activeListing.title : poojaType;
        const effectiveAmountPaise = activeListing ? activeListing.pricePaise : selectedService?.pricePaise;
        const payload: Record<string, unknown> = {
            bookingKind: "pandit",
            fullName: trimmedName,
            phone: trimmedPhone,
            poojaType: effectivePoojaType,
            poojaDate,
            address: trimmedAddress,
            lang,
            city,
            timeSlot,
            preferredLanguage,
            samagriNeeded,
            specialInstructions: trimmedInstructions
        };

        if (activeListing?.id) payload.listingId = activeListing.id;
        if (activeListing?.panditId) {
            payload.panditId = activeListing.panditId;
        } else if (selectedPandit?.id) {
            payload.panditId = selectedPandit.id;
        }
        if (effectiveAmountPaise !== undefined) payload.amountPaise = effectiveAmountPaise;
        payload.website = String(new FormData(e.currentTarget).get("website") ?? "");

        try {
            const response = await fetch("/api/bookings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                const body = await response.json().catch(() => null);
                throw new Error(body?.error || tr("Booking request could not be saved. Please check all fields and try again."));
            }

            const result: { ok: boolean; id: string | null; reference?: string | null } = await response.json();
            // Online payment only when the server has a verified price and the gateway is configured; otherwise "unavailable".
            const paymentState = result.id ? await payFor("booking", result.id) : null;
            setConfirmation({
                id: result.id ?? null,
                reference: result.reference ?? null,
                paymentState,
                fullName: trimmedName,
                phone: trimmedPhone,
                poojaType: effectivePoojaType,
                poojaDate,
                timeSlot,
                city,
                preferredLanguage,
                samagriNeeded,
                address: trimmedAddress,
                specialInstructions: trimmedInstructions,
                panditName: activeListing?.panditName ?? selectedPandit?.name ?? null,
                pricePaise: effectiveAmountPaise
            });
            onBooked?.();
        } catch (err) {
            setSubmitError(err instanceof Error ? err.message : tr("Something went wrong. Please try again."));
        } finally {
            setSubmitting(false);
        }
    };

    const retryPayment = async () => {
        if (!confirmation?.id) return;
        const state = await payFor("booking", confirmation.id);
        setConfirmation((current) => (current ? { ...current, paymentState: state } : current));
    };

    const handleResetAfterConfirm = () => {
        setConfirmation(null);
        setSubmitError("");
        setSpecialInstructions("");
    };

    if (confirmation) {
        const waText = buildWhatsAppMessage(tr, lang, confirmation);
        const waUrl = `https://wa.me/${whatsapp}?text=${encodeURIComponent(waText)}`;

        return (
            <section id="pandit-booking-form" className="pb-section" aria-live="polite">
                <div className="pb-form-card pb-confirm-card">
                    <div className="pb-confirm-icon" aria-hidden="true">
                        <i className="fas fa-check"></i>
                    </div>
                    <span className="pb-confirm-status">
                        <i className="fas fa-clock" aria-hidden="true"></i> {tr("Booking Requested")}
                    </span>
                    <h2>{tr("Your Pandit Booking Request is Received!")}</h2>
                    <p className="pb-form-intro">
                        {tr("Our team will confirm Pandit availability and share payment confirmation details shortly. You can also send your request on WhatsApp for faster coordination.")}
                    </p>

                    {confirmation.paymentState === "paid" && <p className="pb-form-intro">{tr("Payment received. Thank you.")}</p>}
                    {confirmation.paymentState === "failed" && confirmation.id && (
                        <p className="pb-form-intro">
                            {tr("Payment was not completed. You can pay now or confirm on WhatsApp.")}{" "}
                            <button type="button" className="book-btn" onClick={retryPayment}>{tr("Pay online now")}</button>
                        </p>
                    )}

                    <dl className="pb-confirm-summary">
                        <div className="pb-summary-row">
                            <dt>{tr("Booking Reference")}</dt>
                            <dd>{confirmation.reference ?? confirmation.id ?? tr("Assigned shortly")}</dd>
                        </div>
                        <div className="pb-summary-row">
                            <dt>{tr("Status")}</dt>
                            <dd>{tr("Booking Requested")}</dd>
                        </div>
                        <div className="pb-summary-row">
                            <dt>{tr("Puja Type")}</dt>
                            <dd>{tr(confirmation.poojaType)}</dd>
                        </div>
                        <div className="pb-summary-row">
                            <dt>{tr("Pandit")}</dt>
                            <dd>
                                {confirmation.panditName
                                    ? tr(confirmation.panditName)
                                    : tr("Auto-assign verified Pandit")}
                            </dd>
                        </div>
                        <div className="pb-summary-row">
                            <dt>{tr("Date & Time")}</dt>
                            <dd>
                                {formatDateLabel(confirmation.poojaDate, lang)} · {confirmation.timeSlot}
                            </dd>
                        </div>
                        <div className="pb-summary-row">
                            <dt>{tr("City & Language")}</dt>
                            <dd>
                                {tr(confirmation.city)} · {tr(confirmation.preferredLanguage)}
                            </dd>
                        </div>
                        <div className="pb-summary-row">
                            <dt>{tr("Puja Samagri")}</dt>
                            <dd>{confirmation.samagriNeeded ? tr("Yes, Samagri needed") : tr("No, I will arrange")}</dd>
                        </div>
                        {confirmation.pricePaise !== undefined && (
                            <div className="pb-summary-row">
                                <dt>{tr("Estimated Starting Price")}</dt>
                                <dd>{formatInr(confirmation.pricePaise, lang)}</dd>
                            </div>
                        )}
                        <div className="pb-summary-row">
                            <dt>{tr("Address")}</dt>
                            <dd>{confirmation.address}</dd>
                        </div>
                    </dl>

                    <div className="pb-confirm-actions">
                        <a href={waUrl} target="_blank" rel="noopener noreferrer" className="book-btn pb-wa-btn">
                            <i className="fab fa-whatsapp" aria-hidden="true"></i> {tr("Continue on WhatsApp")}
                        </a>
                        {confirmation.id && (
                            <Link
                                href={`/track-booking?id=${encodeURIComponent(confirmation.id)}&phone=${encodeURIComponent(confirmation.phone.replace(/\D/g, "").slice(-4))}`}
                                className="pb-btn-ghost"
                            >
                                <i className="fas fa-location-crosshairs" aria-hidden="true"></i> {tr("Track Live Status")}
                            </Link>
                        )}
                        <Link href="/account" className="pb-btn-ghost">
                            <i className="fas fa-list-check" aria-hidden="true"></i> {copy.myBookings}
                        </Link>
                        <button type="button" className="pb-btn-ghost" onClick={handleResetAfterConfirm}>
                            <i className="fas fa-plus" aria-hidden="true"></i> {tr("Book Another Puja")}
                        </button>
                    </div>
                </div>
            </section>
        );
    }

    if (!user) {
        return (
            <section id="pandit-booking-form" className="pb-section">
                <div className="pb-form-card">
                    <div className="pb-form-header">
                        <h2>{tr("Book a Verified Pandit")}</h2>
                        <p>{tr("Select your puja, date, slot, city, and language to submit a booking request.")}</p>
                    </div>
                    {user === undefined ? (
                        <p className="pb-loading-note">{copy.loading}</p>
                    ) : (
                        <div className="booking-gate">
                            <p>{copy.loginToBook}</p>
                            <div className="booking-gate-actions">
                                <Link className="book-btn" href={loginHref("/pandit-booking", { pandit: selectedPandit?.id, city, service: poojaType, date: poojaDate, slot: timeSlot })}>
                                    {copy.login}
                                </Link>
                                <Link className="book-btn" href={loginHref("/pandit-booking", { pandit: selectedPandit?.id, city, service: poojaType, date: poojaDate, slot: timeSlot }, true)}>
                                    {copy.signup}
                                </Link>
                            </div>
                        </div>
                    )}
                </div>
            </section>
        );
    }

    return (
        <section id="pandit-booking-form" className="pb-section">
            <div className="pb-form-card">
                <div className="pb-form-header">
                    <h2>{tr("Pandit Booking Request")}</h2>
                    <p>{tr("Choose your ritual details from the dropdowns below. Payment is confirmed after Pandit assignment.")}</p>
                </div>

                {/* Selected Verified Pandit Listing Banner */}
                {activeListing && (
                    <div className="pb-selected-banner">
                        <div className="pb-selected-banner-info">
                            <div className="pb-selected-banner-icon" aria-hidden="true">
                                <i className="fas fa-certificate"></i>
                            </div>
                            <div>
                                <strong>{activeListing.title}</strong>
                                <span className="pb-listing-sub">
                                    {tr("Verified Listing by")} {activeListing.panditName} · {formatInr(activeListing.pricePaise, lang)}
                                    {activeListing.duration ? ` · ${activeListing.duration}` : ""}
                                </span>
                            </div>
                        </div>
                        {onClearListing && (
                            <button type="button" className="pb-btn-ghost" onClick={onClearListing}>
                                {tr("Change Service")}
                            </button>
                        )}
                    </div>
                )}

                {/* Selected Pandit / Auto-assign Banner */}
                <div className="pb-selected-banner">
                    <div className="pb-selected-banner-info">
                        <div className="pb-selected-banner-icon">
                            {selectedPandit?.photoUrl ? (
                                <img src={selectedPandit.photoUrl} alt={tr(selectedPandit.name)} />
                            ) : (
                                <i
                                    className={selectedPandit ? (selectedPandit.avatar || "fas fa-om") : "fas fa-user-check"}
                                    aria-hidden="true"
                                ></i>
                            )}
                        </div>
                        <div>
                            <span className="pb-selected-banner-label">
                                {selectedPandit ? tr("Selected Pandit") : tr("Booking Request Mode")}
                            </span>
                            <span className="pb-selected-banner-name">
                                {selectedPandit
                                    ? tr(selectedPandit.name)
                                    : tr("Auto-assign verified Pandit")}
                            </span>
                            <span className="pb-selected-banner-sub">
                                {selectedPandit
                                    ? `${tr(selectedPandit.city)} · ★ ${selectedPandit.rating} · ${selectedPandit.languages.map((l) => tr(l)).join(", ")}`
                                    : tr("We will match the best available verified scholar for your city, language, and slot.")}
                            </span>
                        </div>
                    </div>
                    <div className="pb-selected-banner-actions">
                        <button type="button" className="pb-link-btn" onClick={onScrollToPandits}>
                            {selectedPandit ? tr("Change Pandit") : tr("Pick a Pandit")}
                        </button>
                        {selectedPandit && (
                            <button type="button" className="pb-link-btn" onClick={onClearPandit}>
                                {tr("Auto-assign instead")}
                            </button>
                        )}
                    </div>
                </div>

                <form onSubmit={handleSubmit}>
            {/* Hidden honeypot: people never fill it, bots do. Kept off-screen and out of the tab order. */}
            <div aria-hidden="true" style={{ height: 0, overflow: "hidden" }}>
                <label>
                    Website
                    <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
                </label>
            </div>
            
                    <div className="pb-form-grid">
                        {/* Puja Type Dropdown */}
                        <div className="pb-field is-full">
                            <label htmlFor="pb-pooja-type">
                                <i className="fas fa-pray" aria-hidden="true"></i> {tr("Puja Type")}{" "}
                                <span className="pb-req">*</span>
                            </label>
                            <select
                                id="pb-pooja-type"
                                name="poojaType"
                                value={poojaType}
                                onChange={(e) => {
                                    setPoojaType(e.target.value);
                                    if (selectedListing) onClearListing?.();
                                }}
                                required
                            >
                                <option value="">{tr("Select Puja Type")}</option>
                                {pujaOptions.length > 0 && (
                                    <optgroup label={tr("Verified Pandit Pujas")}>
                                        {pujaOptions.map((l) => (
                                            <option key={l.id} value={`listing:${l.id}`}>
                                                {tr(l.title)} — {formatInr(l.pricePaise, lang)}
                                                {selectedPandit ? "" : ` · ${l.panditName}`}
                                            </option>
                                        ))}
                                    </optgroup>
                                )}
                                <optgroup label={tr("Popular Pandit Services (Price & Duration)")}>
                                    {PANDIT_PUJA_SERVICES.map((service) => (
                                        <option key={service.name} value={service.name}>
                                            {tr(service.name)} — {formatInr(service.pricePaise, lang)} ({service.duration})
                                        </option>
                                    ))}
                                </optgroup>
                                {extraHomePujas.length > 0 && (
                                    <optgroup label={tr("पूजा-पाठ, अनुष्ठान एवं पर्व")}>
                                        {extraHomePujas.map((card) => (
                                            <option key={card.name} value={card.name}>
                                                {tr(card.name)}
                                            </option>
                                        ))}
                                    </optgroup>
                                )}
                                {extraSanskaars.length > 0 && (
                                    <optgroup label={tr("षोडश (16) संस्कार")}>
                                        {extraSanskaars.map(([value, text]) => (
                                            <option key={value} value={value}>
                                                {tr(text)}
                                            </option>
                                        ))}
                                    </optgroup>
                                )}
                            </select>
                        </div>

                        {/* Selected Service Details Card (PRD Page 5) */}
                        {selectedService && (
                            <div className="pb-service-details" aria-label={tr("Selected Service Details")}>
                                <div className="pb-service-top">
                                    <div className="pb-flex-fill">
                                        <span className="puja-tag">{tr(selectedService.tag)}</span>
                                        <h3 className="pb-service-title">{tr(selectedService.name)}</h3>
                                        <p className="pb-service-desc">{tr(selectedService.desc)}</p>
                                    </div>
                                    <div className="pb-service-pricebox">
                                        <span className="pb-service-price">
                                            {formatInr(selectedService.pricePaise, lang)}
                                        </span>
                                        <span className="pb-service-duration">
                                            <i className="fas fa-clock" aria-hidden="true"></i>{" "}
                                            {selectedService.duration}
                                        </span>
                                    </div>
                                </div>

                                <div className="pb-service-cols">
                                    <div className="pb-detail-block">
                                        <h4>
                                            <i className="fas fa-circle-check" aria-hidden="true"></i>{" "}
                                            {tr("Included")}
                                        </h4>
                                        <ul className="pb-detail-list">
                                            {selectedService.includes.map((item) => (
                                                <li key={item}>
                                                    <i className="fas fa-check is-inc" aria-hidden="true"></i>
                                                    <span>{tr(item)}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                    <div className="pb-detail-block">
                                        <h4>
                                            <i className="fas fa-circle-xmark" aria-hidden="true"></i>{" "}
                                            {tr("Not Included")}
                                        </h4>
                                        <ul className="pb-detail-list">
                                            {selectedService.excludes.map((item) => (
                                                <li key={item}>
                                                    <i className="fas fa-xmark is-exc" aria-hidden="true"></i>
                                                    <span>{tr(item)}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>

                                <div className="pb-service-meta-grid">
                                    <div className="pb-meta-note">
                                        <strong>
                                            <i className="fas fa-box-open" aria-hidden="true"></i>{" "}
                                            {tr("Samagri Responsibility")}:
                                        </strong>{" "}
                                        {tr(selectedService.samagriNote)}
                                    </div>
                                    <div className="pb-meta-note">
                                        <strong>
                                            <i className="fas fa-rotate-left" aria-hidden="true"></i>{" "}
                                            {tr("Cancellation Policy")}:
                                        </strong>{" "}
                                        {tr(selectedService.cancellationPolicy)}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Full Name */}
                        <div className="pb-field">
                            <label htmlFor="pb-full-name">
                                <i className="fas fa-user" aria-hidden="true"></i> {tr("Full Name")}{" "}
                                <span className="pb-req">*</span>
                            </label>
                            <input
                                id="pb-full-name"
                                name="fullName"
                                type="text"
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                maxLength={100}
                                placeholder={tr("Enter your full name")}
                                required
                            />
                        </div>

                        {/* Phone */}
                        <div className="pb-field">
                            <label htmlFor="pb-phone">
                                <i className="fas fa-phone" aria-hidden="true"></i> {tr("Mobile Number")}{" "}
                                <span className="pb-req">*</span>
                            </label>
                            <input
                                id="pb-phone"
                                name="phone"
                                type="tel"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                pattern="\+?[0-9 ]{10,15}"
                                title={tr("Enter at least a 10-digit mobile number")}
                                autoComplete="tel"
                                placeholder="+91 98765 43210"
                                required
                            />
                        </div>

                        {/* Puja Date */}
                        <div className="pb-field">
                            <label htmlFor="pb-date">
                                <i className="fas fa-calendar" aria-hidden="true"></i> {tr("Puja Date")}{" "}
                                <span className="pb-req">*</span>
                            </label>
                            <input
                                id="pb-date"
                                name="poojaDate"
                                type="date"
                                min={minDate}
                                value={poojaDate}
                                onChange={(e) => setPoojaDate(e.target.value)}
                                required
                            />
                        </div>

                        {/* Available Time Slot */}
                        <div className="pb-field">
                            <label htmlFor="pb-time-slot">
                                <i className="fas fa-clock" aria-hidden="true"></i> {tr("Available Time")}{" "}
                                <span className="pb-req">*</span>
                            </label>
                            <select
                                id="pb-time-slot"
                                name="timeSlot"
                                value={timeSlot}
                                onChange={(e) => setTimeSlot(e.target.value)}
                                required
                            >
                                <option value="">{tr("Select time slot")}</option>
                                {TIME_SLOTS.map((slot) => (
                                    <option key={slot} value={slot}>
                                        {slot}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* City */}
                        <div className="pb-field">
                            <label htmlFor="pb-city">
                                <i className="fas fa-city" aria-hidden="true"></i> {tr("City")}{" "}
                                <span className="pb-req">*</span>
                            </label>
                            <select
                                id="pb-city"
                                name="city"
                                value={city}
                                onChange={(e) => onCityChange(e.target.value)}
                                required
                            >
                                <option value="">{tr("Select city")}</option>
                                {PANDIT_CITIES.map((c) => (
                                    <option key={c} value={c}>
                                        {tr(c)}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Preferred Language */}
                        <div className="pb-field">
                            <label htmlFor="pb-language">
                                <i className="fas fa-language" aria-hidden="true"></i> {tr("Preferred Language")}{" "}
                                <span className="pb-req">*</span>
                            </label>
                            <select
                                id="pb-language"
                                name="preferredLanguage"
                                value={preferredLanguage}
                                onChange={(e) => onPreferredLanguageChange(e.target.value)}
                                required
                            >
                                <option value="">{tr("Select preferred language")}</option>
                                {PREFERRED_LANGUAGES.map((l) => (
                                    <option key={l} value={l}>
                                        {tr(l)}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Complete Address with Geolocation */}
                        <div className="pb-field is-full">
                            <label htmlFor="pb-address">
                                <i className="fas fa-map-marked-alt" aria-hidden="true"></i> {tr("Complete Address")}{" "}
                                <span className="pb-req">*</span>
                            </label>
                            <div className="pb-address-wrap">
                                <textarea
                                    id="pb-address"
                                    name="address"
                                    maxLength={500}
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                    placeholder={tr("House/Flat no., Building, Street, Landmark, Pincode...")}
                                    required
                                />
                                <button
                                    type="button"
                                    className={`pb-locate-btn${locating ? " fetching" : ""}`}
                                    onClick={getLocation}
                                    disabled={locating}
                                    title={tr("Meri location use karein")}
                                    aria-label={tr("Meri location use karein")}
                                >
                                    <i className="fas fa-location-arrow" aria-hidden="true"></i>
                                </button>
                            </div>
                            {locationStatus && <span className="pb-field-hint">{tr(locationStatus)}</span>}
                        </div>

                        {/* Samagri Toggle */}
                        <div className="pb-field is-full">
                            <label>
                                <i className="fas fa-box-open" aria-hidden="true"></i>{" "}
                                {tr("Puja Samagri chahiye ya nahi?")}
                            </label>
                            <div className="pb-radio-grid" role="radiogroup" aria-label={tr("Puja Samagri")}>
                                <label className={`pb-radio-card${samagriNeeded ? " is-checked" : ""}`}>
                                    <input
                                        type="radio"
                                        name="samagriNeeded"
                                        checked={samagriNeeded}
                                        onChange={() => setSamagriNeeded(true)}
                                    />
                                    <div>
                                        <strong>{tr("Yes, I need Puja Samagri")}</strong>
                                        <span>{tr("Pure Vedic samagri checklist & kit coordinated with the Pandit.")}</span>
                                    </div>
                                </label>
                                <label className={`pb-radio-card${!samagriNeeded ? " is-checked" : ""}`}>
                                    <input
                                        type="radio"
                                        name="samagriNeeded"
                                        checked={!samagriNeeded}
                                        onChange={() => setSamagriNeeded(false)}
                                    />
                                    <div>
                                        <strong>{tr("No, I will arrange Samagri")}</strong>
                                        <span>{tr("We will share the required item list before the puja date.")}</span>
                                    </div>
                                </label>
                            </div>
                        </div>

                        {/* Special Instructions */}
                        <div className="pb-field is-full">
                            <label htmlFor="pb-instructions">
                                <i className="fas fa-note-sticky" aria-hidden="true"></i>{" "}
                                {tr("Special Instructions (Optional)")}
                            </label>
                            <textarea
                                id="pb-instructions"
                                name="specialInstructions"
                                maxLength={500}
                                value={specialInstructions}
                                onChange={(e) => setSpecialInstructions(e.target.value)}
                                placeholder={tr("Any muhurat preference, family custom, parking info, or havan requirements...")}
                            />
                        </div>
                    </div>

                    {submitError && (
                        <div className="pb-error" role="alert">
                            <i className="fas fa-circle-exclamation" aria-hidden="true"></i>
                            <span>{submitError}</span>
                        </div>
                    )}

                    <div className="pb-submit-row">
                        <button type="submit" className="book-btn pb-submit-btn" disabled={submitting}>
                            <i
                                className={submitting ? "fas fa-spinner fa-spin" : "fas fa-calendar-check"}
                                aria-hidden="true"
                            ></i>{" "}
                            {submitting
                                ? tr("Submitting Booking Request...")
                                : selectedService
                                  ? `${tr("Request Pandit Booking")} · ${formatInr(selectedService.pricePaise, lang)}`
                                  : tr("Request Pandit Booking")}
                        </button>
                        <p className="pb-submit-note">
                            {tr("No online payment is charged now. Status starts at Booking Requested; payment confirmation follows after verification.")}
                        </p>
                    </div>
                </form>
            </div>
        </section>
    );
}
