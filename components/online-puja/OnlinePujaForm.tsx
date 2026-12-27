"use client";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { loginHref, readReturnSelection } from "@/lib/booking-return";
import Link from "@/components/LocalLink";
import { useLang } from "@/lib/lang";
import { payFor, type PayResult } from "@/lib/pay-client";
import { localeOf } from "@/lib/i18n/config";
import { useSiteConfig } from "@/lib/site-config";
import { authCopy } from "@/lib/auth-copy";
import {
    ONLINE_PUJA_TIME_SLOTS,
    type OnlinePujaPackage,
    type TempleItem
} from "@/lib/online-puja-data";
import type { LivePanditListing } from "@/components/pandit-portal/ApprovedPanditListings";

type Props = {
    temples: TempleItem[];
    packages: OnlinePujaPackage[];
    selectedTempleSlug: string;
    selectedPackageId: string;
    selectedListing?: LivePanditListing | null;
    onClearListing?: () => void;
    onTempleChange: (slug: string) => void;
    onPackageChange: (id: string) => void;
};

type User = { name: string; phone: string } | null | undefined;

type Confirmation = {
    id: string | null;
    reference: string | null;
    paymentState: PayResult | null;
    templeName: string;
    templeCity: string;
    pujaName: string;
    devoteeName: string;
    phone: string;
    gotra: string;
    sankalpDetails: string;
    poojaDate: string;
    timeSlot: string;
    prasadNeeded: boolean;
    address: string;
    basePricePaise: number;
    prasadFeePaise: number;
    totalPaise: number;
    specialInstructions: string;
};

function formatINR(paise: number, langLocale: string) {
    return new Intl.NumberFormat(langLocale, {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0
    }).format(Math.round(paise / 100));
}

export default function OnlinePujaForm({
    temples,
    packages,
    selectedTempleSlug,
    selectedPackageId,
    selectedListing,
    onClearListing,
    onTempleChange,
    onPackageChange
}: Props) {
    const { lang, tr } = useLang();
    const { whatsapp } = useSiteConfig();
    const copy = authCopy(lang, tr);
    const locale = localeOf(lang);

    const [user, setUser] = useState<User>(undefined);
    // Set after mount so SSR and client hydration stay identical.
    const [minDate, setMinDate] = useState("");

    const [devoteeName, setDevoteeName] = useState("");
    const [phone, setPhone] = useState("");
    const [gotra, setGotra] = useState("");
    const [sankalpDetails, setSankalpDetails] = useState("");
    const [poojaDate, setPoojaDate] = useState("");
    const [timeSlot, setTimeSlot] = useState(ONLINE_PUJA_TIME_SLOTS[0] ?? "");
    const [prasadNeeded, setPrasadNeeded] = useState(false);
    const [deliveryAddress, setDeliveryAddress] = useState("");
    const [specialInstructions, setSpecialInstructions] = useState("");

    // Restores the date and slot chosen before a login round trip (see loginHref).
    useEffect(() => {
        const saved = readReturnSelection(["date", "slot"]);
        if (saved.date && /^\d{4}-\d{2}-\d{2}$/.test(saved.date)) setPoojaDate(saved.date);
        if (saved.slot && (ONLINE_PUJA_TIME_SLOTS as readonly string[]).includes(saved.slot)) setTimeSlot(saved.slot);
    }, []);

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

    useEffect(() => {
        fetch("/api/auth/me")
            .then((r) => r.json())
            .then((d) => {
                const u = d?.user ?? null;
                setUser(u);
                if (u) {
                    setDevoteeName((prev) => prev || u.name || "");
                    setPhone((prev) => prev || u.phone || "");
                }
            })
            .catch(() => setUser(null));
    }, []);

    useEffect(() => {
        const now = new Date();
        const pad = (n: number) => String(n).padStart(2, "0");
        const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
        setMinDate(today);
    }, []);

    const activeTempleSlug = selectedTempleSlug || temples[0]?.slug || "";
    const selectedTemple = useMemo(
        () => temples.find((t) => t.slug === activeTempleSlug) ?? temples[0] ?? null,
        [temples, activeTempleSlug]
    );

    const templePackages = useMemo(() => {
        if (!selectedTemple) return packages;
        return packages.filter((p) => p.templeSlug === selectedTemple.slug);
    }, [packages, selectedTemple]);

    const selectedPkg = useMemo(() => {
        return (
            templePackages.find((p) => p.id === selectedPackageId) ??
            templePackages[0] ??
            packages.find((p) => p.id === selectedPackageId) ??
            null
        );
    }, [templePackages, packages, selectedPackageId]);

    // Turn off prasad option if the selected package doesn't support it.
    useEffect(() => {
        if (selectedPkg && !selectedPkg.prasadAvailable && prasadNeeded) {
            setPrasadNeeded(false);
        }
    }, [selectedPkg, prasadNeeded]);

    const effectivePrasadAvailable = selectedListing ? selectedListing.prasadAvailable : Boolean(selectedPkg?.prasadAvailable);
    const basePricePaise = selectedListing ? selectedListing.pricePaise : (selectedPkg?.pricePaise ?? 0);
    const prasadFeePaise = prasadNeeded && effectivePrasadAvailable
        ? (selectedListing ? selectedListing.prasadFeePaise : (selectedPkg?.prasadFeePaise ?? 0))
        : 0;
    const totalPaise = basePricePaise + prasadFeePaise;

    const handleTempleSelect = (slug: string) => {
        onTempleChange(slug);
        const firstForTemple = packages.find((p) => p.templeSlug === slug);
        if (firstForTemple) {
            onPackageChange(firstForTemple.id);
        }
    };

    const buildWhatsappUrl = (data: Confirmation) => {
        const dateLabel = data.poojaDate
            ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric" }).format(
                  new Date(`${data.poojaDate}T00:00:00`)
              )
            : "To be confirmed";

        const lines = [
            "Namaste! I have submitted an Online Temple Puja booking request:",
            "",
            data.id ? `*Ref ID:* ${data.id}` : "*Ref ID:* Pending",
            `*Status:* Booking Requested (Unpaid)`,
            `*Temple:* ${data.templeName}${data.templeCity ? ` (${data.templeCity})` : ""}`,
            `*Puja:* ${data.pujaName}`,
            `*Devotee:* ${data.devoteeName}`,
            `*Phone:* ${data.phone}`,
            data.gotra ? `*Gotra:* ${data.gotra}` : "",
            `*Date:* ${dateLabel}`,
            `*Slot:* ${data.timeSlot}`,
            `*Sankalp:* ${data.sankalpDetails}`,
            `*Prasad Delivery:* ${data.prasadNeeded ? "Yes" : "No"}`,
            data.prasadNeeded && data.address ? `*Delivery Address:* ${data.address}` : "",
            data.specialInstructions ? `*Special Instructions:* ${data.specialInstructions}` : "",
            `*Estimated Total:* ${formatINR(data.totalPaise, "en-IN")}`
        ].filter(Boolean);

        return `https://wa.me/${whatsapp}?text=${encodeURIComponent(lines.join("\n"))}`;
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError("");

        if (!selectedTemple || !selectedPkg) {
            setError(tr("Please select a temple and a puja package."));
            return;
        }
        const trimmedName = devoteeName.trim();
        const trimmedPhone = phone.trim();
        const trimmedSankalp = sankalpDetails.trim();
        const trimmedAddress = deliveryAddress.trim();

        if (!trimmedName) {
            setError(tr("Please enter the devotee name."));
            return;
        }
        if (!/^\+?[0-9 ]{10,15}$/.test(trimmedPhone)) {
            setError(tr("Please enter a valid 10-digit mobile number."));
            return;
        }
        if (!trimmedSankalp) {
            setError(tr("Please share your sankalp details or prayer wish."));
            return;
        }
        if (!poojaDate) {
            setError(tr("Please choose a preferred puja date."));
            return;
        }
        if (prasadNeeded && !trimmedAddress) {
            setError(tr("Please enter a complete delivery address for Prasad."));
            return;
        }

        const finalAddress = prasadNeeded ? trimmedAddress : "Online / Temple Puja";
        const effectivePujaName = selectedListing ? selectedListing.title : selectedPkg.name;
        const payload = {
            bookingKind: "online_puja" as const,
            fullName: trimmedName,
            phone: trimmedPhone,
            poojaType: effectivePujaName,
            poojaDate,
            address: finalAddress,
            lang,
            timeSlot,
            ...(selectedTemple.id ? { templeId: selectedTemple.id } : {}),
            ...(selectedListing ? { listingId: selectedListing.id, panditId: selectedListing.panditId } : (selectedPkg.id ? { onlinePujaId: selectedPkg.id } : {})),
            devoteeName: trimmedName,
            ...(gotra.trim() ? { gotra: gotra.trim() } : {}),
            sankalpDetails: trimmedSankalp,
            prasadNeeded,
            ...(specialInstructions.trim() ? { specialInstructions: specialInstructions.trim() } : {}),
            amountPaise: totalPaise,
            website: String(new FormData(e.currentTarget).get("website") ?? ""),
            // E-puja customers can be abroad: the server stores their zone, the time slot stays in India time.
            customerTimezone: Intl.DateTimeFormat().resolvedOptions().timeZone
        };

        setSubmitting(true);
        try {
            const res = await fetch("/api/bookings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            const data = await res.json().catch(() => ({}));
            if (res.status === 401) {
                setUser(null);
                setError(tr("Your session expired. Please login again."));
                return;
            }
            if (!res.ok || !data?.ok) {
                setError(data?.error ? String(data.error) : tr("Could not submit booking. Please try again."));
                return;
            }

            const id = typeof data.id === "string" ? data.id : null;
            // Online payment only when the server has a verified price and the gateway is configured; otherwise "unavailable".
            const paymentState = id ? await payFor("booking", id) : null;
            setConfirmation({
                id,
                reference: typeof data.reference === "string" ? data.reference : null,
                paymentState,
                templeName: selectedTemple.name,
                templeCity: selectedTemple.city,
                pujaName: effectivePujaName,
                devoteeName: trimmedName,
                phone: trimmedPhone,
                gotra: gotra.trim(),
                sankalpDetails: trimmedSankalp,
                poojaDate,
                timeSlot,
                prasadNeeded,
                address: finalAddress,
                basePricePaise,
                prasadFeePaise,
                totalPaise,
                specialInstructions: specialInstructions.trim()
            });
        } catch {
            setError(tr("Network error. Please check your connection and try again."));
        } finally {
            setSubmitting(false);
        }
    };

    const resetForAnother = () => {
        setConfirmation(null);
        setError("");
        setSankalpDetails("");
        setSpecialInstructions("");
        setPrasadNeeded(false);
        setDeliveryAddress("");
    };

    return (
        <section id="online-puja-booking" className="booking-section section">
            <div className="container">
                <div className="booking-card op-booking-card">
                    <div className="section-header op-form-head">
                        <h2 className="section-title">{tr("Book Online Temple Puja")}</h2>
                        <p className="section-subtitle">
                            {tr("Select your sacred temple, puja package, sankalp details, and preferred time slot using the dropdowns below.")}
                        </p>
                    </div>

                    {user === undefined ? (
                        <p className="op-loading-note">{copy.loading}</p>
                    ) : user === null ? (
                        <div className="booking-gate">
                            <p>{copy.loginToBook}</p>
                            <div className="booking-gate-actions">
                                <Link className="book-btn" href={loginHref("/online-puja", { temple: selectedTempleSlug, package: selectedPackageId, date: poojaDate, slot: timeSlot })}>
                                    {copy.login}
                                </Link>
                                <Link className="book-btn" href={loginHref("/online-puja", { temple: selectedTempleSlug, package: selectedPackageId, date: poojaDate, slot: timeSlot }, true)}>
                                    {copy.signup}
                                </Link>
                            </div>
                        </div>
                    ) : confirmation ? (
                        <div className="op-confirm-card">
                            <div className="op-confirm-icon" aria-hidden="true">
                                <i className="fas fa-check"></i>
                            </div>
                            <h3 className="op-success-title">
                                {tr("Sankalp Booking Received")}
                            </h3>
                            <div className="op-status-badge">
                                <i className="fas fa-clock" aria-hidden="true"></i>
                                <span>{tr("Booking Requested")}</span>
                            </div>

                            {confirmation.paymentState === "paid" && <p>{tr("Payment received. Thank you.")}</p>}
                            {confirmation.paymentState === "failed" && (
                                <p>{tr("Payment was not completed. You can pay now or confirm on WhatsApp.")}</p>
                            )}

                            <div className="op-confirm-grid">
                                <div className="op-confirm-row">
                                    <span>{tr("Booking Reference")}</span>
                                    <strong>{confirmation.reference ?? confirmation.id ?? tr("Pending confirmation")}</strong>
                                </div>
                                <div className="op-confirm-row">
                                    <span>{tr("Temple")}</span>
                                    <strong>
                                        {confirmation.templeName} ({confirmation.templeCity})
                                    </strong>
                                </div>
                                <div className="op-confirm-row">
                                    <span>{tr("Puja Package")}</span>
                                    <strong>{confirmation.pujaName}</strong>
                                </div>
                                <div className="op-confirm-row">
                                    <span>{tr("Devotee")}</span>
                                    <strong>
                                        {confirmation.devoteeName}
                                        {confirmation.gotra ? ` (${tr("Gotra")}: ${confirmation.gotra})` : ""}
                                    </strong>
                                </div>
                                <div className="op-confirm-row">
                                    <span>{tr("Date & Slot")}</span>
                                    <strong>
                                        {confirmation.poojaDate} • {confirmation.timeSlot}
                                    </strong>
                                </div>
                                <div className="op-confirm-row">
                                    <span>{tr("Prasad Delivery")}</span>
                                    <strong>{confirmation.prasadNeeded ? tr("Yes") : tr("No")}</strong>
                                </div>
                                {confirmation.prasadNeeded && (
                                    <div className="op-confirm-row">
                                        <span>{tr("Delivery Address")}</span>
                                        <strong>{confirmation.address}</strong>
                                    </div>
                                )}
                                <div className="op-confirm-row">
                                    <span>{tr("Estimated Total (Unpaid)")}</span>
                                    <strong className="op-gold">
                                        {formatINR(confirmation.totalPaise, locale)}
                                    </strong>
                                </div>
                            </div>

                            <div className="op-confirm-actions">
                                <a
                                    className="book-btn"
                                    href={buildWhatsappUrl(confirmation)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    <i className="fab fa-whatsapp" aria-hidden="true"></i>{" "}
                                    {tr("Confirm on WhatsApp")}
                                </a>
                                {confirmation.id && (
                                    <Link
                                        className="op-secondary-btn"
                                        href={`/track-booking?id=${encodeURIComponent(confirmation.id)}&phone=${encodeURIComponent(confirmation.phone.replace(/\D/g, "").slice(-4))}`}
                                    >
                                        <i className="fas fa-location-crosshairs" aria-hidden="true"></i>{" "}
                                        {tr("Track Live Status")}
                                    </Link>
                                )}
                                <Link className="op-secondary-btn" href="/account">
                                    <i className="fas fa-receipt" aria-hidden="true"></i> {tr("My Bookings")}
                                </Link>
                                <button type="button" className="op-secondary-btn" onClick={resetForAnother}>
                                    <i className="fas fa-rotate-left" aria-hidden="true"></i>{" "}
                                    {tr("Book Another Puja")}
                                </button>
                            </div>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} noValidate>
                            {/* Hidden honeypot: people never fill it, bots do. Kept off-screen and out of the tab order. */}
            <div aria-hidden="true" style={{ height: 0, overflow: "hidden" }}>
                <label>
                    Website
                    <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
                </label>
            </div>
            
                            {selectedListing && (
                                <div className="op-listing-banner">
                                    <div>
                                        <strong className="op-gold">{selectedListing.title}</strong>
                                        <p className="op-listing-sub">
                                            {tr("Verified Pandit Listing by")} {selectedListing.panditName} · {formatINR(selectedListing.pricePaise, locale)}
                                            {selectedListing.duration ? ` · ${selectedListing.duration}` : ""}
                                        </p>
                                    </div>
                                    {onClearListing && (
                                        <button type="button" className="op-secondary-btn" onClick={onClearListing}>
                                            {tr("Use Standard Package")}
                                        </button>
                                    )}
                                </div>
                            )}
                            <div className="op-form-grid">
                                <div className="op-field">
                                    <label className="op-label" htmlFor="op-temple">
                                        <i className="fas fa-gopuram" aria-hidden="true"></i>
                                        {tr("Temple Selection")}
                                    </label>
                                    <select
                                        id="op-temple"
                                        className="op-select"
                                        value={selectedTemple?.slug ?? ""}
                                        onChange={(e) => handleTempleSelect(e.target.value)}
                                        required
                                    >
                                        {temples.map((t) => (
                                            <option key={t.slug} value={t.slug}>
                                                {t.name} — {t.city}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="op-field">
                                    <label className="op-label" htmlFor="op-puja">
                                        <i className="fas fa-pray" aria-hidden="true"></i>
                                        {tr("Puja Type")}
                                    </label>
                                    <select
                                        id="op-puja"
                                        className="op-select"
                                        value={selectedPkg?.id ?? ""}
                                        onChange={(e) => onPackageChange(e.target.value)}
                                        required
                                    >
                                        {templePackages.length === 0 && (
                                            <option value="">{tr("No packages for this temple")}</option>
                                        )}
                                        {templePackages.map((pkg) => (
                                            <option key={pkg.id} value={pkg.id}>
                                                {pkg.name} — {formatINR(pkg.pricePaise, locale)} ({pkg.duration})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {selectedPkg && (
                                <div className="op-pkg-details">
                                    <div className="op-pkg-details-head">
                                        <div>
                                            <h3>{selectedPkg.name}</h3>
                                            <p>{selectedPkg.desc}</p>
                                        </div>
                                        <div className="op-details-price">
                                            <strong>{formatINR(selectedPkg.pricePaise, locale)}</strong>
                                            <span>
                                                <i className="fas fa-clock" aria-hidden="true"></i>{" "}
                                                {selectedPkg.duration}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="op-lists-grid">
                                        <div className="op-list-box is-inc">
                                            <h4>
                                                <i className="fas fa-check-circle" aria-hidden="true"></i>
                                                {tr("Included")}
                                            </h4>
                                            <ul>
                                                {selectedPkg.includes.map((item) => (
                                                    <li key={item}>
                                                        <i className="fas fa-check" aria-hidden="true"></i>
                                                        <span>{item}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>

                                        <div className="op-list-box is-exc">
                                            <h4>
                                                <i className="fas fa-times-circle" aria-hidden="true"></i>
                                                {tr("Excluded")}
                                            </h4>
                                            <ul>
                                                {selectedPkg.excludes.map((item) => (
                                                    <li key={item}>
                                                        <i className="fas fa-minus" aria-hidden="true"></i>
                                                        <span>{item}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>

                                    <div className="op-policy-row">
                                        <span>
                                            <i className="fas fa-gift" aria-hidden="true"></i>
                                            {selectedPkg.prasadAvailable
                                                ? `${tr("Prasad available")} (+${formatINR(selectedPkg.prasadFeePaise, locale)})`
                                                : tr("Prasad shipping unavailable")}
                                        </span>
                                        <span>
                                            <i className="fas fa-shield-halved" aria-hidden="true"></i>
                                            {selectedPkg.cancellationPolicy}
                                        </span>
                                    </div>
                                </div>
                            )}

                            <div className="op-form-grid">
                                <div className="op-field">
                                    <label className="op-label" htmlFor="op-devotee">
                                        <i className="fas fa-user" aria-hidden="true"></i>
                                        {tr("Devotee Name")}
                                    </label>
                                    <input
                                        id="op-devotee"
                                        type="text"
                                        className="op-input"
                                        maxLength={100}
                                        value={devoteeName}
                                        onChange={(e) => setDevoteeName(e.target.value)}
                                        placeholder={tr("Full name for Sankalp")}
                                        required
                                    />
                                </div>

                                <div className="op-field">
                                    <label className="op-label" htmlFor="op-phone">
                                        <i className="fas fa-phone" aria-hidden="true"></i>
                                        {tr("Contact Phone")}
                                    </label>
                                    <input
                                        id="op-phone"
                                        type="tel"
                                        className="op-input"
                                        pattern="\+?[0-9 ]{10,15}"
                                        autoComplete="tel"
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value)}
                                        placeholder={tr("10-digit WhatsApp number")}
                                        required
                                    />
                                </div>

                                <div className="op-field">
                                    <label className="op-label" htmlFor="op-gotra">
                                        <i className="fas fa-leaf" aria-hidden="true"></i>
                                        {tr("Gotra")} <span className="op-opt">({tr("Optional")})</span>
                                    </label>
                                    <input
                                        id="op-gotra"
                                        type="text"
                                        className="op-input"
                                        maxLength={80}
                                        value={gotra}
                                        onChange={(e) => setGotra(e.target.value)}
                                        placeholder={tr("e.g., Bharadwaj, Kashyap")}
                                    />
                                </div>

                                <div className="op-field">
                                    <label className="op-label" htmlFor="op-date">
                                        <i className="fas fa-calendar" aria-hidden="true"></i>
                                        {tr("Puja Date")}
                                    </label>
                                    <input
                                        id="op-date"
                                        type="date"
                                        className="op-input"
                                        min={minDate}
                                        value={poojaDate}
                                        onChange={(e) => setPoojaDate(e.target.value)}
                                        required
                                    />
                                </div>

                                <div className="op-field">
                                    <label className="op-label" htmlFor="op-slot">
                                        <i className="fas fa-clock" aria-hidden="true"></i>
                                        {tr("Available Slot")}
                                    </label>
                                    <select
                                        id="op-slot"
                                        className="op-select"
                                        value={timeSlot}
                                        onChange={(e) => setTimeSlot(e.target.value)}
                                        required
                                    >
                                        {ONLINE_PUJA_TIME_SLOTS.map((slot) => (
                                            <option key={slot} value={slot}>
                                                {slot}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="op-field">
                                    <span className="op-label">
                                        <i className="fas fa-box-open" aria-hidden="true"></i>
                                        {tr("Prasad Delivery Option")}
                                    </span>
                                    <div className="op-prasad-toggle" role="group" aria-label={tr("Prasad Delivery Option")}>
                                        <button
                                            type="button"
                                            className={`op-choice-btn${!prasadNeeded ? " is-selected" : ""}`}
                                            aria-pressed={!prasadNeeded}
                                            onClick={() => setPrasadNeeded(false)}
                                        >
                                            <i className="fas fa-ban" aria-hidden="true"></i>
                                            {tr("No Prasad")}
                                        </button>
                                        <button
                                            type="button"
                                            className={`op-choice-btn${prasadNeeded ? " is-selected" : ""}`}
                                            aria-pressed={prasadNeeded}
                                            disabled={!selectedPkg?.prasadAvailable}
                                            onClick={() => setPrasadNeeded(true)}
                                        >
                                            <i className="fas fa-gift" aria-hidden="true"></i>
                                            {tr("Yes")}
                                            {selectedPkg?.prasadAvailable
                                                ? ` (+${formatINR(selectedPkg.prasadFeePaise, locale)})`
                                                : ""}
                                        </button>
                                    </div>
                                </div>

                                {prasadNeeded && (
                                    <div className="op-field op-field-full">
                                        <label className="op-label" htmlFor="op-address">
                                            <i className="fas fa-map-marked-alt" aria-hidden="true"></i>
                                            {tr("Prasad Delivery Address")}
                                        </label>
                                        <textarea
                                            id="op-address"
                                            className="op-textarea"
                                            maxLength={500}
                                            value={deliveryAddress}
                                            onChange={(e) => setDeliveryAddress(e.target.value)}
                                            placeholder={tr("House/Flat, Street, Area, City, State, PIN Code")}
                                            required={prasadNeeded}
                                        />
                                    </div>
                                )}

                                <div className="op-field op-field-full">
                                    <label className="op-label" htmlFor="op-sankalp">
                                        <i className="fas fa-om" aria-hidden="true"></i>
                                        {tr("Sankalp Details")}
                                    </label>
                                    <textarea
                                        id="op-sankalp"
                                        className="op-textarea"
                                        maxLength={600}
                                        value={sankalpDetails}
                                        onChange={(e) => setSankalpDetails(e.target.value)}
                                        placeholder={tr("Family member names, nakshatra, and purpose / wish for the sankalp...")}
                                        required
                                    />
                                </div>

                                <div className="op-field op-field-full">
                                    <label className="op-label" htmlFor="op-notes">
                                        <i className="fas fa-note-sticky" aria-hidden="true"></i>
                                        {tr("Special Instructions")} <span className="op-opt">({tr("Optional")})</span>
                                    </label>
                                    <textarea
                                        id="op-notes"
                                        className="op-textarea"
                                        maxLength={400}
                                        value={specialInstructions}
                                        onChange={(e) => setSpecialInstructions(e.target.value)}
                                        placeholder={tr("Preferred language for video update or any special request...")}
                                    />
                                </div>
                            </div>

                            <div className="op-summary-box">
                                <h3>
                                    <i className="fas fa-indian-rupee-sign" aria-hidden="true"></i>
                                    {tr("Payment Summary")}
                                </h3>
                                <div className="op-summary-line">
                                    <span>{selectedPkg ? selectedPkg.name : tr("Selected Puja Package")}</span>
                                    <span>{formatINR(basePricePaise, locale)}</span>
                                </div>
                                {prasadNeeded && (
                                    <div className="op-summary-line">
                                        <span>{tr("Prasad Box & Courier Delivery")}</span>
                                        <span>+{formatINR(prasadFeePaise, locale)}</span>
                                    </div>
                                )}
                                <div className="op-summary-line op-summary-total">
                                    <span>{tr("Estimated Total")}</span>
                                    <strong>{formatINR(totalPaise, locale)}</strong>
                                </div>
                                <div className="op-payment-note">
                                    <i className="fas fa-circle-info" aria-hidden="true"></i>
                                    <span>
                                        {tr("Payment at confirmation / Razorpay gateway coming soon — unpaid request. Our team will confirm your temple slot on WhatsApp.")}
                                    </span>
                                </div>
                            </div>

                            {error && (
                                <div className="op-error-box" role="alert">
                                    <i className="fas fa-triangle-exclamation" aria-hidden="true"></i>
                                    <span>{error}</span>
                                </div>
                            )}

                            <button type="submit" className="book-btn op-submit-btn" disabled={submitting || !selectedPkg}>
                                <i className={submitting ? "fas fa-spinner fa-spin" : "fas fa-hands-praying"} aria-hidden="true"></i>
                                <span>{submitting ? tr("Submitting Request...") : tr("Request Online Puja Booking")}</span>
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </section>
    );
}
