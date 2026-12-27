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
import { FALLBACK_EVENTS, type EventItem } from "@/lib/marketplace-data";

type EventConfirmation = {
    id: string | null;
    eventName: string;
    eventType: string;
    pricePaise?: number;
    fullName: string;
    phone: string;
    city: string;
    poojaDate: string;
    address: string;
    specialInstructions: string;
};

function formatInr(paise: number, lang: Lang): string {
    return `₹${new Intl.NumberFormat(localeOf(lang)).format(Math.round(paise / 100))}`;
}

function formatDate(dateStr: string, lang: Lang): string {
    if (!dateStr) return "";
    const parsed = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return dateStr;
    return new Intl.DateTimeFormat(localeOf(lang), {
        day: "numeric",
        month: "short",
        year: "numeric"
    }).format(parsed);
}

function buildEventWhatsApp(c: EventConfirmation): string {
    const lines = [
        "Namaste! I have submitted a Religious Katha / Event Booking request:",
        "",
        `Ref: ${c.id ?? "Pending"}`,
        `Event: ${c.eventName} (${c.eventType})`,
        `Contact: ${c.fullName} (${c.phone})`,
        `City: ${c.city}`,
        `Venue / Address: ${c.address}`
    ];
    if (c.poojaDate) lines.push(`Preferred Date: ${c.poojaDate}`);
    if (c.pricePaise !== undefined) lines.push(`Starting Package: ₹${Math.round(c.pricePaise / 100)}`);
    if (c.specialInstructions) lines.push(`Notes: ${c.specialInstructions}`);
    return lines.join("\n");
}

function iconForEventType(eventType: string): string {
    const t = eventType.toLowerCase();
    if (t.includes("ram")) return "fas fa-fire-flame-curved";
    if (t.includes("bhagwat")) return "fas fa-book-open";
    if (t.includes("sundarkand")) return "fas fa-music";
    if (t.includes("shiv")) return "fas fa-om";
    if (t.includes("satsang")) return "fas fa-hands-praying";
    return "fas fa-calendar-days";
}

export default function EventsPage() {
    const { lang, tr } = useLang();
    const { whatsapp } = useSiteConfig();
    const { addItem, itemCount } = useCart();
    const copy = authCopy(lang, tr);

    const [cityFilter, setCityFilter] = useState("");
    const [typeFilter, setTypeFilter] = useState("");
    const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(FALLBACK_EVENTS[0] ?? null);
    const [addedId, setAddedId] = useState("");

    const [user, setUser] = useState<{ name: string; phone: string } | null | undefined>(undefined);
    const [minDate, setMinDate] = useState("");
    const [fullName, setFullName] = useState("");
    const [phone, setPhone] = useState("");
    const [eventCity, setEventCity] = useState(FALLBACK_EVENTS[0]?.city ?? "");
    const [poojaDate, setPoojaDate] = useState("");
    const [address, setAddress] = useState("");
    const [specialInstructions, setSpecialInstructions] = useState("");

    // Restores the event, city and date chosen before a login round trip (see loginHref).
    useEffect(() => {
        const saved = readReturnSelection(["event", "city", "date"]);
        const match = FALLBACK_EVENTS.find((x) => x.id === saved.event);
        if (match) {
            setSelectedEvent(match);
            setEventCity(match.city);
        }
        if (saved.city) setEventCity(saved.city);
        if (saved.date && /^\d{4}-\d{2}-\d{2}$/.test(saved.date)) setPoojaDate(saved.date);
    }, []);

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [confirmation, setConfirmation] = useState<EventConfirmation | null>(null);

    const cities = useMemo(
        () => Array.from(new Set(FALLBACK_EVENTS.map((e) => e.city))).sort(),
        []
    );
    const eventTypes = useMemo(
        () => Array.from(new Set(FALLBACK_EVENTS.map((e) => e.eventType))).sort(),
        []
    );

    const filteredEvents = useMemo(() => {
        return FALLBACK_EVENTS.filter((evt) => {
            if (cityFilter && evt.city !== cityFilter) return false;
            if (typeFilter && evt.eventType !== typeFilter) return false;
            return true;
        });
    }, [cityFilter, typeFilter]);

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

    const handleSelectForBooking = (evt: EventItem) => {
        setSelectedEvent(evt);
        setEventCity(evt.city);
        setConfirmation(null);
        setError("");
        const el = document.getElementById("event-booking-form");
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    const handleAddToCart = (evt: EventItem) => {
        addItem({
            id: evt.id,
            kind: "event",
            name: evt.name,
            subtitle: `${evt.eventType} · ${evt.duration} · ${evt.city}`,
            pricePaise: evt.pricePaise,
            qty: 1,
            href: "/events"
        });
        setAddedId(evt.id);
        window.setTimeout(() => setAddedId(""), 2500);
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (submitting) return;
        setError("");

        const trimmedName = fullName.trim();
        const trimmedPhone = phone.trim();
        const trimmedCity = eventCity.trim();
        const trimmedAddress = address.trim();
        const trimmedNotes = specialInstructions.trim();

        if (!trimmedName || !/^\+?[0-9 ]{10,15}$/.test(trimmedPhone)) {
            setError(tr("Please enter a valid full name and 10-digit mobile number."));
            return;
        }
        if (!trimmedCity || !trimmedAddress) {
            setError(tr("Please provide the event city and complete venue address."));
            return;
        }

        const poojaType = selectedEvent?.name ?? "Religious Katha / Event";
        const payload: Record<string, unknown> = {
            bookingKind: "event",
            fullName: trimmedName,
            phone: trimmedPhone,
            poojaType,
            city: trimmedCity,
            address: trimmedAddress,
            lang
        };
        if (poojaDate) payload.poojaDate = poojaDate;
        if (trimmedNotes) payload.specialInstructions = trimmedNotes;
        if (selectedEvent) payload.amountPaise = selectedEvent.pricePaise;

        setSubmitting(true);
        try {
            const res = await fetch("/api/bookings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            if (!res.ok) {
                const body = await res.json().catch(() => null);
                throw new Error(body?.error || tr("Could not submit event booking request. Please try again."));
            }
            const data: { ok: boolean; id: string | null } = await res.json();
            setConfirmation({
                id: data.id ?? null,
                eventName: poojaType,
                eventType: selectedEvent?.eventType ?? "Event",
                pricePaise: selectedEvent?.pricePaise,
                fullName: trimmedName,
                phone: trimmedPhone,
                city: trimmedCity,
                poojaDate,
                address: trimmedAddress,
                specialInstructions: trimmedNotes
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
                    <span className="mp-crumb-current">{tr("Religious Katha & Events")}</span>
                </nav>

                <section className="mp-hero">
                    <span className="mp-eyebrow">
                        <i className="fas fa-calendar-days" aria-hidden="true"></i> {tr("Katha, Bhajan & Mahotsav")}
                    </span>
                    <h1 className="mp-title">{tr("Religious Katha & Events")}</h1>
                    <p className="mp-subtitle">
                        {tr(
                            "Organize sacred Ramkatha, Shrimad Bhagwat, Sundarkand Path, Shiv Puran, Satsang, and Festival Mahotsavs with experienced Vyas Ji and devotional mandalis."
                        )}
                    </p>
                </section>

                {/* City & Event Type Filters */}
                <section className="mp-filters" aria-label={tr("Filter events")}>
                    <div className="mp-filter-row">
                        <label className="mp-field">
                            <span className="mp-label">{tr("City")}</span>
                            <select
                                className="mp-select"
                                value={cityFilter}
                                onChange={(e) => setCityFilter(e.target.value)}
                            >
                                <option value="">{tr("All Cities")}</option>
                                {cities.map((c) => (
                                    <option key={c} value={c}>
                                        {tr(c)}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className="mp-field">
                            <span className="mp-label">{tr("Event Type")}</span>
                            <select
                                className="mp-select"
                                value={typeFilter}
                                onChange={(e) => setTypeFilter(e.target.value)}
                            >
                                <option value="">{tr("All Event Types")}</option>
                                {eventTypes.map((et) => (
                                    <option key={et} value={et}>
                                        {tr(et)}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <div className="mp-filter-actions ev-filter-actions">
                            {(cityFilter || typeFilter) && (
                                <button
                                    type="button"
                                    className="mp-btn-ghost mp-btn-sm"
                                    onClick={() => {
                                        setCityFilter("");
                                        setTypeFilter("");
                                    }}
                                >
                                    <i className="fas fa-rotate-left" aria-hidden="true"></i> {tr("Reset Filters")}
                                </button>
                            )}
                        </div>
                    </div>
                </section>

                <div className="mp-results-bar">
                    <span>
                        {tr("Showing")} <strong>{filteredEvents.length}</strong>{" "}
                        {tr("katha & event packages")}
                    </span>
                    <a href="#event-booking-form" className="mp-btn-ghost mp-btn-sm">
                        <i className="fas fa-paper-plane" aria-hidden="true"></i> {tr("Jump to Booking Form")}
                    </a>
                </div>

                {/* Events Grid */}
                {filteredEvents.length === 0 ? (
                    <div className="mp-card mp-card-lg ev-card-center">
                        <p className="mp-card-desc">
                            {tr("No events match these filters right now. Try resetting filters or submit a custom request below.")}
                        </p>
                        <button
                            type="button"
                            className="mp-btn-ghost"
                            onClick={() => {
                                setCityFilter("");
                                setTypeFilter("");
                            }}
                        >
                            {tr("Show All Events")}
                        </button>
                    </div>
                ) : (
                    <section className="mp-grid">
                        {filteredEvents.map((evt) => {
                            const isSelected = selectedEvent?.id === evt.id;
                            return (
                                <article
                                    key={evt.id}
                                    className={`mp-card mp-card-interactive${isSelected ? " mp-card-featured" : ""}`}
                                >
                                    <div className="mp-card-head">
                                        <div className="mp-card-icon">
                                            <i className={iconForEventType(evt.eventType)} aria-hidden="true"></i>
                                        </div>
                                        <span className="mp-badge mp-badge-gold">{tr(evt.eventType)}</span>
                                    </div>

                                    <h2 className="mp-card-title">{tr(evt.name)}</h2>
                                    <p className="mp-card-desc">{tr(evt.desc)}</p>

                                    <div className="mp-card-meta">
                                        <span>
                                            <i className="fas fa-location-dot" aria-hidden="true"></i> {tr(evt.city)}
                                        </span>
                                        <span>
                                            <i className="fas fa-clock" aria-hidden="true"></i> {tr(evt.duration)}
                                        </span>
                                        <span>
                                            <i className="fas fa-calendar" aria-hidden="true"></i>{" "}
                                            {formatDate(evt.eventDate, lang)}
                                        </span>
                                        <span>
                                            <i className="fas fa-users" aria-hidden="true"></i> {tr(evt.organizer)}
                                        </span>
                                    </div>
                                    <p className="mp-hint">
                                        <strong>{tr("Venue")}:</strong> {tr(evt.venue)}
                                    </p>

                                    <div className="mp-card-footer">
                                        <div className="mp-price">
                                            {formatInr(evt.pricePaise, lang)}
                                            <span className="mp-price-unit">{tr("Starting package")}</span>
                                        </div>
                                        <div className="mp-inline-actions">
                                            <button
                                                type="button"
                                                className="mp-btn-ghost mp-btn-sm"
                                                onClick={() => handleAddToCart(evt)}
                                            >
                                                <i className="fas fa-cart-plus" aria-hidden="true"></i>{" "}
                                                {addedId === evt.id ? tr("Added!") : tr("Add")}
                                            </button>
                                            <button
                                                type="button"
                                                className="mp-btn mp-btn-sm"
                                                onClick={() => handleSelectForBooking(evt)}
                                            >
                                                {isSelected ? tr("Selected") : tr("Book Event")}
                                            </button>
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </section>
                )}

                {/* Booking Request Section */}
                <section id="event-booking-form" className="mp-section">
                    {confirmation ? (
                        <div className="mp-card mp-card-lg mp-card-featured" aria-live="polite">
                            <div>
                                <span className="mp-badge mp-badge-success">
                                    <i className="fas fa-check-circle" aria-hidden="true"></i> {tr("Booking Requested")}
                                </span>
                            </div>
                            <h2 className="mp-section-title">{tr("Your Event Booking Request is Received!")}</h2>
                            <p className="mp-card-desc">
                                {tr(
                                    "Our katha & event coordination team will contact you to finalize Vyas Ji, mandali availability, dates, and stage/sound needs."
                                )}
                            </p>

                            <div className="mp-summary">
                                <div className="mp-summary-row">
                                    <span>{tr("Booking Reference")}</span>
                                    <strong>{confirmation.id ?? tr("Assigned shortly")}</strong>
                                </div>
                                <div className="mp-summary-row">
                                    <span>{tr("Event Package")}</span>
                                    <strong>{tr(confirmation.eventName)}</strong>
                                </div>
                                <div className="mp-summary-row">
                                    <span>{tr("City & Date")}</span>
                                    <strong>
                                        {tr(confirmation.city)}
                                        {confirmation.poojaDate ? ` · ${formatDate(confirmation.poojaDate, lang)}` : ""}
                                    </strong>
                                </div>
                                {confirmation.pricePaise !== undefined && (
                                    <div className="mp-summary-row">
                                        <span>{tr("Estimated Starting Price")}</span>
                                        <strong>
                                            {formatInr(confirmation.pricePaise, lang)} ({tr("Unpaid Request")})
                                        </strong>
                                    </div>
                                )}
                                <div className="mp-summary-row">
                                    <span>{tr("Venue Address")}</span>
                                    <strong className="cp-text-end">{confirmation.address}</strong>
                                </div>
                            </div>

                            <div className="mp-inline-actions">
                                <a
                                    href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(
                                        buildEventWhatsApp(confirmation)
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
                                        setSpecialInstructions("");
                                    }}
                                >
                                    {tr("Book Another Event")}
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="mp-card mp-card-lg">
                            <form className="mp-form" onSubmit={handleSubmit}>
                                <div>
                                    <span className="mp-badge mp-badge-accent cp-badge-mb">
                                        {tr("Custom & Scheduled Bookings")}
                                    </span>
                                    <h2 className="mp-section-title">{tr("Request Katha / Religious Event Booking")}</h2>
                                    <p className="mp-section-sub">
                                        {tr(
                                            "Select a package above or choose from the dropdown below. Payment is confirmed after organizer & date approval."
                                        )}
                                    </p>
                                </div>

                                <div className="mp-form-grid">
                                    <label className="mp-field mp-field-full">
                                        <span className="mp-label">{tr("Selected Event / Katha")} *</span>
                                        <select
                                            className="mp-select"
                                            value={selectedEvent?.id ?? ""}
                                            onChange={(e) => {
                                                const match = FALLBACK_EVENTS.find((x) => x.id === e.target.value) ?? null;
                                                setSelectedEvent(match);
                                                if (match) setEventCity(match.city);
                                            }}
                                        >
                                            {FALLBACK_EVENTS.map((evt) => (
                                                <option key={evt.id} value={evt.id}>
                                                    {evt.name} — {formatInr(evt.pricePaise, lang)} ({evt.duration})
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
                                            placeholder={tr("Your name / organizer name")}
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
                                        <span className="mp-label">{tr("City")} *</span>
                                        <input
                                            className="mp-input"
                                            type="text"
                                            required
                                            maxLength={100}
                                            value={eventCity}
                                            onChange={(e) => setEventCity(e.target.value)}
                                            placeholder={tr("Event city")}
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
                                        <span className="mp-label">{tr("Venue / Complete Address")} *</span>
                                        <textarea
                                            className="mp-textarea"
                                            rows={2}
                                            required
                                            maxLength={500}
                                            value={address}
                                            onChange={(e) => setAddress(e.target.value)}
                                            placeholder={tr("Home, society clubhouse, temple hall, or banquet address")}
                                        />
                                    </label>
                                    <label className="mp-field mp-field-full">
                                        <span className="mp-label">{tr("Expected Gathering & Requirements (Optional)")}</span>
                                        <textarea
                                            className="mp-textarea"
                                            rows={3}
                                            maxLength={900}
                                            value={specialInstructions}
                                            onChange={(e) => setSpecialInstructions(e.target.value)}
                                            placeholder={tr(
                                                "Estimated guests, language preference, sound system / pandal / prasad assistance needed..."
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
                                            {tr("Please login or sign up to submit an event booking request.")}
                                        </p>
                                        <div className="mp-inline-actions">
                                            <Link className="mp-btn" href={loginHref("/events", { event: selectedEvent?.id, city: eventCity, date: poojaDate })}>
                                                {copy.login}
                                            </Link>
                                            <Link className="mp-btn-ghost" href={loginHref("/events", { event: selectedEvent?.id, city: eventCity, date: poojaDate }, true)}>
                                                {copy.signup}
                                            </Link>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="mp-inline-actions">
                                        <button type="submit" className="mp-btn" disabled={submitting}>
                                            <i className="fas fa-paper-plane" aria-hidden="true"></i>{" "}
                                            {submitting ? tr("Submitting...") : tr("Submit Event Request")}
                                        </button>
                                        {selectedEvent && (
                                            <button
                                                type="button"
                                                className="mp-btn-ghost"
                                                onClick={() => handleAddToCart(selectedEvent)}
                                            >
                                                <i className="fas fa-cart-plus" aria-hidden="true"></i>{" "}
                                                {addedId === selectedEvent.id
                                                    ? tr("Added to Cart!")
                                                    : tr("Add Package to Cart")}
                                            </button>
                                        )}
                                        <a
                                            href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(
                                                `Namaste! I want to inquire about ${
                                                    selectedEvent?.name ?? "Religious Katha & Events"
                                                }.`
                                            )}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="mp-btn-ghost"
                                        >
                                            <i className="fab fa-whatsapp" aria-hidden="true"></i>{" "}
                                            {tr("WhatsApp Inquiry")}
                                        </a>
                                    </div>
                                )}
                            </form>
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
}
