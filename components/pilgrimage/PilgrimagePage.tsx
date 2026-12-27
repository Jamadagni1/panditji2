"use client";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { loginHref, readReturnSelection } from "@/lib/booking-return";
import Link from "@/components/LocalLink";
import SubNavbar from "@/components/SubNavbar";
import { useLang } from "@/lib/lang";
import { Lang, localeOf } from "@/lib/i18n/config";
import { useSiteConfig } from "@/lib/site-config";
import { authCopy } from "@/lib/auth-copy";
import { useCart } from "@/lib/cart";
import { FALLBACK_PILGRIMAGE, type PilgrimagePackage } from "@/lib/marketplace-data";

type YatraConfirmation = {
    id: string | null;
    packageName: string;
    templeCity: string;
    state: string;
    durationDays: number;
    travelers: number;
    poojaDate: string;
    estimatedTotalPaise: number;
    fullName: string;
    phone: string;
    notes: string;
};

function formatInr(paise: number, lang: Lang): string {
    return `₹${new Intl.NumberFormat(localeOf(lang)).format(Math.round(paise / 100))}`;
}

function buildYatraWhatsApp(c: YatraConfirmation): string {
    const lines = [
        "Namaste! I have submitted a Pilgrimage / Temple Yatra booking request:",
        "",
        `Ref: ${c.id ?? "Pending"}`,
        `Package: ${c.packageName}`,
        `Destination: ${c.templeCity}, ${c.state} (${c.durationDays} days)`,
        `Travelers: ${c.travelers}`,
        `Estimated Total: ₹${Math.round(c.estimatedTotalPaise / 100)}`,
        `Contact: ${c.fullName} (${c.phone})`
    ];
    if (c.poojaDate) lines.push(`Preferred Start Date: ${c.poojaDate}`);
    if (c.notes) lines.push(`Notes: ${c.notes}`);
    return lines.join("\n");
}

export default function PilgrimagePage() {
    const { lang, tr } = useLang();
    const { whatsapp } = useSiteConfig();
    const { addItem, itemCount } = useCart();
    const copy = authCopy(lang, tr);

    const [stateFilter, setStateFilter] = useState("");
    const [selectedPkg, setSelectedPkg] = useState<PilgrimagePackage | null>(FALLBACK_PILGRIMAGE[0] ?? null);
    const [addedId, setAddedId] = useState("");

    const [user, setUser] = useState<{ name: string; phone: string } | null | undefined>(undefined);
    const [minDate, setMinDate] = useState("");
    const [fullName, setFullName] = useState("");
    const [phone, setPhone] = useState("");
    const [travelers, setTravelers] = useState(2);
    const [poojaDate, setPoojaDate] = useState("");
    const [notes, setNotes] = useState("");

    // Restores the package, travelers and date chosen before a login round trip (see loginHref).
    useEffect(() => {
        const saved = readReturnSelection(["pkg", "travelers", "date"]);
        const match = FALLBACK_PILGRIMAGE.find((x) => x.id === saved.pkg);
        if (match) setSelectedPkg(match);
        const count = Number(saved.travelers);
        if (Number.isInteger(count) && count >= 1 && count <= 50) setTravelers(count);
        if (saved.date && /^\d{4}-\d{2}-\d{2}$/.test(saved.date)) setPoojaDate(saved.date);
    }, []);

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [confirmation, setConfirmation] = useState<YatraConfirmation | null>(null);

    const states = useMemo(
        () => Array.from(new Set(FALLBACK_PILGRIMAGE.map((p) => p.state))).sort(),
        []
    );

    const filteredPackages = useMemo(
        () => FALLBACK_PILGRIMAGE.filter((p) => !stateFilter || p.state === stateFilter),
        [stateFilter]
    );

    const estimatedTotalPaise = selectedPkg ? selectedPkg.pricePaise * travelers : 0;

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

    const handleSelectPackage = (pkg: PilgrimagePackage) => {
        setSelectedPkg(pkg);
        setConfirmation(null);
        setError("");
        const el = document.getElementById("pilgrimage-booking-form");
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    const handleAddToCart = (pkg: PilgrimagePackage) => {
        addItem({
            id: pkg.id,
            kind: "pilgrimage",
            name: pkg.name,
            subtitle: `${pkg.durationDays} Days · ${pkg.templeCity}, ${pkg.state}`,
            pricePaise: pkg.pricePaise,
            qty: 1,
            href: "/pilgrimage"
        });
        setAddedId(pkg.id);
        window.setTimeout(() => setAddedId(""), 2500);
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (submitting || !selectedPkg) return;
        setError("");

        const trimmedName = fullName.trim();
        const trimmedPhone = phone.trim();
        const trimmedNotes = notes.trim();

        if (!trimmedName || !/^\+?[0-9 ]{10,15}$/.test(trimmedPhone)) {
            setError(tr("Please enter a valid full name and 10-digit mobile number."));
            return;
        }
        if (travelers < 1 || travelers > 50) {
            setError(tr("Travelers count must be between 1 and 50."));
            return;
        }

        const specialInstructions = [
            `Travelers: ${travelers}`,
            `Duration: ${selectedPkg.durationDays} Days`,
            `State: ${selectedPkg.state}`,
            trimmedNotes ? `Notes: ${trimmedNotes}` : ""
        ]
            .filter(Boolean)
            .join("\n")
            .slice(0, 990);

        const payload: Record<string, unknown> = {
            bookingKind: "pilgrimage",
            fullName: trimmedName,
            phone: trimmedPhone,
            poojaType: selectedPkg.name,
            city: selectedPkg.templeCity,
            address: "Pilgrimage Booking",
            lang,
            specialInstructions,
            amountPaise: estimatedTotalPaise
        };
        if (poojaDate) payload.poojaDate = poojaDate;

        setSubmitting(true);
        try {
            const res = await fetch("/api/bookings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            if (!res.ok) {
                const body = await res.json().catch(() => null);
                throw new Error(body?.error || tr("Could not submit pilgrimage request. Please try again."));
            }
            const data: { ok: boolean; id: string | null } = await res.json();
            setConfirmation({
                id: data.id ?? null,
                packageName: selectedPkg.name,
                templeCity: selectedPkg.templeCity,
                state: selectedPkg.state,
                durationDays: selectedPkg.durationDays,
                travelers,
                poojaDate,
                estimatedTotalPaise,
                fullName: trimmedName,
                phone: trimmedPhone,
                notes: trimmedNotes
            });
        } catch (err) {
            setError(err instanceof Error ? err.message : tr("Something went wrong. Please try again."));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="mp-page cp-page">
            <SubNavbar>
                <li>
                    <Link className="nav-link" href="/services">
                        {tr("Services")}
                    </Link>
                </li>
                <li>
                    <Link className="nav-link" href="/cart">
                        <i className="fas fa-shopping-cart" aria-hidden="true"></i> {tr("Cart")}
                        {itemCount > 0 ? ` (${itemCount})` : ""}
                    </Link>
                </li>
                <li>
                    <Link className="nav-link" href="/">
                        {tr("Home")}
                    </Link>
                </li>
            </SubNavbar>

            <main className="mp-container">
                <nav className="mp-breadcrumbs" aria-label={tr("Breadcrumb")}>
                    <Link href="/">{tr("Home")}</Link>
                    <span aria-hidden="true">/</span>
                    <Link href="/categories">{tr("Categories")}</Link>
                    <span aria-hidden="true">/</span>
                    <span className="mp-crumb-current">{tr("Pilgrimage & Temple Services")}</span>
                </nav>

                <section className="mp-hero">
                    <span className="mp-eyebrow">
                        <i className="fas fa-route" aria-hidden="true"></i> {tr("Sacred Yatra & Darshan")}
                    </span>
                    <h1 className="mp-title">{tr("Pilgrimage & Temple Yatra Packages")}</h1>
                    <p className="mp-subtitle">
                        {tr(
                            "Senior-friendly, spiritually curated pilgrimages across Kashi, Ayodhya, Ujjain, Char Dham, Tirupati, Somnath, Dwarka, and Rameshwaram."
                        )}
                    </p>
                </section>

                {/* State Chips Filter */}
                <section className="mp-tabs" aria-label={tr("Filter by state")}>
                    <button
                        type="button"
                        className={`mp-tab${stateFilter === "" ? " mp-tab-active" : ""}`}
                        onClick={() => setStateFilter("")}
                    >
                        {tr("All States")} ({FALLBACK_PILGRIMAGE.length})
                    </button>
                    {states.map((st) => (
                        <button
                            key={st}
                            type="button"
                            className={`mp-tab${stateFilter === st ? " mp-tab-active" : ""}`}
                            onClick={() => setStateFilter(st)}
                        >
                            {tr(st)}
                        </button>
                    ))}
                </section>

                {/* Packages Grid */}
                <section className="mp-grid-2">
                    {filteredPackages.map((pkg) => {
                        const isSelected = selectedPkg?.id === pkg.id;
                        return (
                            <article
                                key={pkg.id}
                                className={`mp-card mp-card-lg mp-card-interactive${
                                    isSelected ? " mp-card-featured" : ""
                                }`}
                            >
                                <div className="mp-card-head">
                                    <div className="mp-chips">
                                        <span className="mp-badge mp-badge-gold">
                                            <i className="fas fa-sun" aria-hidden="true"></i> {pkg.durationDays}{" "}
                                            {tr("Days")}
                                        </span>
                                        <span className="mp-badge mp-badge-muted">{tr(pkg.state)}</span>
                                    </div>
                                    <div className="mp-price cp-text-end">
                                        {formatInr(pkg.pricePaise, lang)}
                                        <span className="mp-price-unit">{tr("Per person")}</span>
                                    </div>
                                </div>

                                <h2 className="mp-card-title">{tr(pkg.name)}</h2>
                                <div className="mp-card-meta">
                                    <span>
                                        <i className="fas fa-gopuram" aria-hidden="true"></i> {tr(pkg.templeCity)}
                                    </span>
                                </div>
                                <p className="mp-card-desc">{tr(pkg.desc)}</p>

                                <div className="yatra-lists">
                                    <div>
                                        <strong className="yatra-list-head is-inc">
                                            <i className="fas fa-check-circle" aria-hidden="true"></i>{" "}
                                            {tr("Included")}
                                        </strong>
                                        <ul>
                                            {pkg.includes.map((item) => (
                                                <li key={item}>{tr(item)}</li>
                                            ))}
                                        </ul>
                                    </div>
                                    <div>
                                        <strong className="yatra-list-head is-exc">
                                            <i className="fas fa-minus-circle" aria-hidden="true"></i>{" "}
                                            {tr("Excluded")}
                                        </strong>
                                        <ul>
                                            {pkg.excludes.map((item) => (
                                                <li key={item}>{tr(item)}</li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>

                                <div className="mp-card-footer">
                                    <button
                                        type="button"
                                        className="mp-btn-ghost mp-btn-sm"
                                        onClick={() => handleAddToCart(pkg)}
                                    >
                                        <i className="fas fa-cart-plus" aria-hidden="true"></i>{" "}
                                        {addedId === pkg.id ? tr("Added!") : tr("Add to Cart")}
                                    </button>
                                    <button
                                        type="button"
                                        className="mp-btn mp-btn-sm"
                                        onClick={() => handleSelectPackage(pkg)}
                                    >
                                        <i className="fas fa-route" aria-hidden="true"></i>{" "}
                                        {isSelected ? tr("Selected for Booking") : tr("Book Yatra")}
                                    </button>
                                </div>
                            </article>
                        );
                    })}
                </section>

                {/* Booking Request Section */}
                <section id="pilgrimage-booking-form" className="mp-section">
                    {confirmation ? (
                        <div className="mp-card mp-card-lg mp-card-featured" aria-live="polite">
                            <div>
                                <span className="mp-badge mp-badge-success">
                                    <i className="fas fa-check-circle" aria-hidden="true"></i> {tr("Booking Requested")}
                                </span>
                            </div>
                            <h2 className="mp-section-title">{tr("Your Pilgrimage Request is Received!")}</h2>
                            <p className="mp-card-desc">
                                {tr(
                                    "Our yatra coordinator will confirm room availability, darshan guidance, and payment schedule shortly."
                                )}
                            </p>

                            <div className="mp-summary">
                                <div className="mp-summary-row">
                                    <span>{tr("Booking Reference")}</span>
                                    <strong>{confirmation.id ?? tr("Assigned shortly")}</strong>
                                </div>
                                <div className="mp-summary-row">
                                    <span>{tr("Yatra Package")}</span>
                                    <strong>{tr(confirmation.packageName)}</strong>
                                </div>
                                <div className="mp-summary-row">
                                    <span>{tr("Destination")}</span>
                                    <strong>
                                        {tr(confirmation.templeCity)}, {tr(confirmation.state)} (
                                        {confirmation.durationDays} {tr("Days")})
                                    </strong>
                                </div>
                                <div className="mp-summary-row">
                                    <span>{tr("Travelers")}</span>
                                    <strong>{confirmation.travelers}</strong>
                                </div>
                                {confirmation.poojaDate && (
                                    <div className="mp-summary-row">
                                        <span>{tr("Preferred Start Date")}</span>
                                        <strong>{confirmation.poojaDate}</strong>
                                    </div>
                                )}
                                <div className="mp-summary-total">
                                    <span>{tr("Estimated Total (Unpaid)")}</span>
                                    <strong>{formatInr(confirmation.estimatedTotalPaise, lang)}</strong>
                                </div>
                            </div>

                            <div className="mp-inline-actions">
                                <a
                                    href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(
                                        buildYatraWhatsApp(confirmation)
                                    )}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mp-btn mp-btn-whatsapp"
                                >
                                    <i className="fab fa-whatsapp" aria-hidden="true"></i>{" "}
                                    {tr("Continue on WhatsApp")}
                                </a>
                                <Link href="/track-booking" className="mp-btn-ghost">
                                    <i className="fas fa-location-dot" aria-hidden="true"></i> {tr("Track Booking")}
                                </Link>
                                <button
                                    type="button"
                                    className="mp-btn-ghost"
                                    onClick={() => {
                                        setConfirmation(null);
                                        setNotes("");
                                    }}
                                >
                                    {tr("Book Another Yatra")}
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="mp-split">
                            <div className="mp-card mp-card-lg">
                                <form className="mp-form" onSubmit={handleSubmit}>
                                    <div>
                                        <span className="mp-badge mp-badge-accent cp-badge-mb">
                                            {tr("Yatra Booking Request")}
                                        </span>
                                        <h2 className="mp-section-title">{tr("Book Your Pilgrimage Package")}</h2>
                                        <p className="mp-section-sub">
                                            {tr(
                                                "Choose your package, travelers count, and preferred travel date. Advance payment is collected only after itinerary confirmation."
                                            )}
                                        </p>
                                    </div>

                                    <div className="mp-form-grid">
                                        <label className="mp-field mp-field-full">
                                            <span className="mp-label">{tr("Selected Package")} *</span>
                                            <select
                                                className="mp-select"
                                                value={selectedPkg?.id ?? ""}
                                                onChange={(e) => {
                                                    const match =
                                                        FALLBACK_PILGRIMAGE.find((x) => x.id === e.target.value) ??
                                                        null;
                                                    setSelectedPkg(match);
                                                }}
                                            >
                                                {FALLBACK_PILGRIMAGE.map((pkg) => (
                                                    <option key={pkg.id} value={pkg.id}>
                                                        {pkg.name} ({pkg.durationDays} Days) —{" "}
                                                        {formatInr(pkg.pricePaise, lang)}/person
                                                    </option>
                                                ))}
                                            </select>
                                        </label>

                                        <label className="mp-field">
                                            <span className="mp-label">{tr("Full Name")} *</span>
                                            <input
                                                className="mp-input"
                                                type="text"
                                                required
                                                maxLength={100}
                                                value={fullName}
                                                onChange={(e) => setFullName(e.target.value)}
                                                placeholder={tr("Lead traveler name")}
                                            />
                                        </label>
                                        <label className="mp-field">
                                            <span className="mp-label">{tr("Mobile Number")} *</span>
                                            <input
                                                className="mp-input"
                                                type="tel"
                                                required
                                                maxLength={15}
                                                value={phone}
                                                onChange={(e) => setPhone(e.target.value)}
                                                placeholder="+91 98765 43210"
                                            />
                                        </label>
                                        <label className="mp-field">
                                            <span className="mp-label">{tr("Number of Travelers")} *</span>
                                            <input
                                                className="mp-input"
                                                type="number"
                                                min={1}
                                                max={50}
                                                required
                                                value={travelers}
                                                onChange={(e) =>
                                                    setTravelers(Math.max(1, Math.min(50, Number(e.target.value) || 1)))
                                                }
                                            />
                                        </label>
                                        <label className="mp-field">
                                            <span className="mp-label">{tr("Preferred Start Date (Optional)")}</span>
                                            <input
                                                className="mp-input"
                                                type="date"
                                                min={minDate || undefined}
                                                value={poojaDate}
                                                onChange={(e) => setPoojaDate(e.target.value)}
                                            />
                                        </label>
                                        <label className="mp-field mp-field-full">
                                            <span className="mp-label">
                                                {tr("Special Notes / Senior Citizen Assistance (Optional)")}
                                            </span>
                                            <textarea
                                                className="mp-textarea"
                                                rows={3}
                                                maxLength={700}
                                                value={notes}
                                                onChange={(e) => setNotes(e.target.value)}
                                                placeholder={tr(
                                                    "Pickup point, room preference, wheelchair/elderly care, specific temple puja requests..."
                                                )}
                                            />
                                        </label>
                                    </div>

                                    {error && (
                                        <div className="mp-alert mp-alert-error" role="alert">
                                            <i className="fas fa-circle-exclamation" aria-hidden="true"></i>
                                            <span>{error}</span>
                                        </div>
                                    )}

                                    {user === undefined ? (
                                        <p className="mp-hint">{copy.loading}</p>
                                    ) : user === null ? (
                                        <div className="mp-summary">
                                            <p className="mp-card-desc">
                                                {tr("Please login or sign up to submit your pilgrimage booking request.")}
                                            </p>
                                            <div className="mp-inline-actions">
                                                <Link className="mp-btn" href={loginHref("/pilgrimage", { pkg: selectedPkg?.id, travelers, date: poojaDate })}>
                                                    {copy.login}
                                                </Link>
                                                <Link
                                                    className="mp-btn-ghost"
                                                    href={loginHref("/pilgrimage", { pkg: selectedPkg?.id, travelers, date: poojaDate }, true)}
                                                >
                                                    {copy.signup}
                                                </Link>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="mp-inline-actions">
                                            <button type="submit" className="mp-btn" disabled={submitting}>
                                                <i className="fas fa-paper-plane" aria-hidden="true"></i>{" "}
                                                {submitting ? tr("Submitting...") : tr("Submit Yatra Request")}
                                            </button>
                                            <a
                                                href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(
                                                    `Namaste! I want to inquire about ${
                                                        selectedPkg?.name ?? "Pilgrimage Yatra"
                                                    } for ${travelers} travelers.`
                                                )}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="mp-btn-ghost"
                                            >
                                                <i className="fab fa-whatsapp" aria-hidden="true"></i>{" "}
                                                {tr("Ask on WhatsApp")}
                                            </a>
                                        </div>
                                    )}
                                </form>
                            </div>

                            {/* Estimate Summary Sidebar */}
                            {selectedPkg && (
                                <aside className="mp-summary mp-summary-sticky">
                                    <h3 className="mp-summary-title">
                                        <i className="fas fa-receipt" aria-hidden="true"></i> {tr("Yatra Estimate")}
                                    </h3>
                                    <div className="mp-summary-row">
                                        <span>{tr("Package")}</span>
                                        <strong className="cp-text-end">{tr(selectedPkg.name)}</strong>
                                    </div>
                                    <div className="mp-summary-row">
                                        <span>{tr("Duration")}</span>
                                        <span>
                                            {selectedPkg.durationDays} {tr("Days")}
                                        </span>
                                    </div>
                                    <div className="mp-summary-row">
                                        <span>{tr("Rate per Person")}</span>
                                        <span>{formatInr(selectedPkg.pricePaise, lang)}</span>
                                    </div>
                                    <div className="mp-summary-row">
                                        <span>{tr("Travelers")}</span>
                                        <span>× {travelers}</span>
                                    </div>
                                    <div className="mp-summary-total">
                                        <span>{tr("Estimated Total")}</span>
                                        <strong>{formatInr(estimatedTotalPaise, lang)}</strong>
                                    </div>
                                    <button
                                        type="button"
                                        className="mp-btn-ghost mp-btn-block"
                                        onClick={() => handleAddToCart(selectedPkg)}
                                    >
                                        <i className="fas fa-cart-plus" aria-hidden="true"></i>{" "}
                                        {addedId === selectedPkg.id ? tr("Added to Cart!") : tr("Add 1 Seat to Cart")}
                                    </button>
                                    <p className="mp-summary-note">
                                        {tr(
                                            "Final quote is confirmed after verifying travel dates, room sharing, and temple darshan slot rules."
                                        )}
                                    </p>
                                </aside>
                            )}
                        </div>
                    )}
                </section>
            </main>

            <style jsx>{`
                .yatra-lists {
                    display: grid;
                    grid-template-columns: minmax(0, 1fr);
                    gap: 0.75rem;
                    padding: 0.85rem 0.95rem;
                    border-radius: 14px;
                    background: var(--bg-subtle);
                    border: 1px solid var(--border);
                    font-size: 0.84rem;
                }
                @media (min-width: 560px) {
                    .yatra-lists {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }
                }
                .yatra-list-head {
                    display: inline-flex;
                    align-items: center;
                    gap: 0.35rem;
                    margin-bottom: 0.35rem;
                    font-size: 0.8rem;
                    text-transform: uppercase;
                    letter-spacing: 0.03em;
                }
                .yatra-list-head.is-inc {
                    color: var(--success);
                }
                .yatra-list-head.is-exc {
                    color: var(--danger);
                }
                .yatra-lists ul {
                    padding-left: 1.05rem;
                    display: flex;
                    flex-direction: column;
                    gap: 0.25rem;
                    color: var(--text-secondary);
                    line-height: 1.4;
                }
            `}</style>
        </div>
    );
}
