"use client";
import { FormEvent, useEffect, useState } from "react";
import Link from "@/components/LocalLink";
import SubNavbar from "@/components/SubNavbar";
import { useLang } from "@/lib/lang";
import { localeOf } from "@/lib/i18n/config";
import { useSiteConfig } from "@/lib/site-config";
import { BOOKING_TRACK_STEPS } from "@/lib/marketplace-data";

type TrackedBooking = {
    id: string;
    poojaType: string;
    bookingKind: string;
    status: string;
    trackingStage: string;
    poojaDate: string | null;
    timeSlot: string | null;
    city: string | null;
    paymentStatus: string | null;
    createdAt: string;
};

const KIND_TEXT: Record<string, string> = {
    home: "Home Puja",
    pandit: "Pandit Booking",
    online_puja: "Online / Temple Puja",
    kundli: "Kundli & Astrology",
    event: "Katha / Event",
    pilgrimage: "Pilgrimage Yatra",
    astrology: "Astrology Consultation",
    course: "Religious Course",
    yoga: "Yoga Session"
};

const STATUS_STAGE_FALLBACK: Record<string, string> = {
    new: "requested",
    requested: "requested",
    pending: "requested",
    payment_confirmed: "payment_confirmed",
    paid: "payment_confirmed",
    assigned: "provider_assigned",
    provider_assigned: "provider_assigned",
    accepted: "accepted",
    confirmed: "accepted",
    scheduled: "scheduled",
    completed: "completed",
    cancelled: "cancelled",
    refunded: "cancelled"
};

function resolveStage(booking: TrackedBooking): string {
    const raw = (booking.trackingStage || booking.status || "requested").toLowerCase();
    if (BOOKING_TRACK_STEPS.some((s) => s.key === raw)) return raw;
    return STATUS_STAGE_FALLBACK[raw] ?? "requested";
}

function stageLabel(key: string): string {
    return BOOKING_TRACK_STEPS.find((s) => s.key === key)?.label ?? key;
}

export default function TrackBookingPage() {
    const { lang, tr } = useLang();
    const { whatsapp } = useSiteConfig();

    const [bookingId, setBookingId] = useState("");
    const [phoneLast4, setPhoneLast4] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [booking, setBooking] = useState<TrackedBooking | null>(null);

    // Prefill from ?id=&phone= query parameters after mount (hydration-safe).
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const idParam = params.get("id")?.trim();
        const phoneParam = params.get("phone")?.replace(/\D/g, "").slice(-4);
        if (idParam) setBookingId(idParam);
        if (phoneParam) setPhoneLast4(phoneParam);
    }, []);

    const handleLookup = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const id = bookingId.trim();
        const digits = phoneLast4.replace(/\D/g, "").slice(-4);

        if (!id) {
            setError(tr("Please enter your Booking Reference ID."));
            return;
        }
        if (digits.length !== 4) {
            setError(tr("Please enter the last 4 digits of your registered mobile number."));
            return;
        }

        setLoading(true);
        setError("");
        setBooking(null);

        try {
            const url = `/api/bookings/track?id=${encodeURIComponent(id)}&phone=${encodeURIComponent(digits)}`;
            const res = await fetch(url);
            const data = await res.json();
            if (!res.ok || !data?.ok || !data?.booking) {
                setError(
                    data?.error ||
                    data?.message ||
                    tr("No matching booking found. Please double-check your Booking Reference ID and last 4 phone digits.")
                );
                return;
            }
            setBooking(data.booking as TrackedBooking);
        } catch {
            setError(tr("Unable to check booking status right now. Please try again."));
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (value: string | null) => {
        if (!value) return "—";
        const parsed = value.includes("T") ? new Date(value) : new Date(`${value}T00:00:00`);
        if (Number.isNaN(parsed.getTime())) return value;
        return new Intl.DateTimeFormat(localeOf(lang), {
            day: "numeric",
            month: "short",
            year: "numeric"
        }).format(parsed);
    };

    const activeStage = booking ? resolveStage(booking) : null;
    const isCancelled = activeStage === "cancelled";
    const activeIndex = activeStage
        ? BOOKING_TRACK_STEPS.findIndex((s) => s.key === activeStage)
        : -1;

    const whatsappSupportHref = () => {
        const msg = booking
            ? `Namaste! I need help with Booking Ref: ${booking.id} (${booking.poojaType}). Current status: ${stageLabel(activeStage ?? "requested")}.`
            : `Namaste! I need help tracking my booking.`;
        return `https://wa.me/${whatsapp}?text=${encodeURIComponent(msg)}`;
    };

    return (
        <div className="mp-page">
            <SubNavbar>
                <li><Link className="nav-link" href="/services">{tr("Services")}</Link></li>
                <li><Link className="nav-link" href="/cart">{tr("Cart")}</Link></li>
                <li><Link className="nav-link" href="/support">{tr("Support")}</Link></li>
                <li><Link className="nav-link" href="/">{tr("Home")}</Link></li>
            </SubNavbar>

            <main className="mp-container-narrow">
                <section className="mp-hero">
                    <span className="mp-eyebrow">
                        <i className="fas fa-route"></i> {tr("Live Status")}
                    </span>
                    <h1 className="mp-title">{tr("Track Your Booking")}</h1>
                    <p className="mp-subtitle">
                        {tr("Enter your Booking Reference ID and the last 4 digits of your registered mobile number to check live progress across all 7 stages.")}
                    </p>
                </section>

                <section className="mp-card mp-card-lg" style={{ marginBottom: "1.5rem" }}>
                    <form className="mp-form tb-form" onSubmit={handleLookup}>
                        <div className="mp-field">
                            <label htmlFor="tb-id" className="mp-label">{tr("Booking Reference ID")} *</label>
                            <input
                                id="tb-id"
                                className="mp-input"
                                type="text"
                                required
                                value={bookingId}
                                onChange={(e) => setBookingId(e.target.value)}
                                placeholder="e.g. 550e8400-e29b-41d4-a716-446655440000"
                                autoComplete="off"
                            />
                        </div>
                        <div className="mp-field">
                            <label htmlFor="tb-phone" className="mp-label">{tr("Last 4 Digits of Phone")} *</label>
                            <input
                                id="tb-phone"
                                className="mp-input"
                                type="text"
                                required
                                inputMode="numeric"
                                pattern="[0-9]{4}"
                                maxLength={4}
                                value={phoneLast4}
                                onChange={(e) => setPhoneLast4(e.target.value.replace(/\D/g, "").slice(0, 4))}
                                placeholder="1234"
                                autoComplete="off"
                            />
                        </div>
                        <button type="submit" className="mp-btn tb-submit" disabled={loading}>
                            <i className="fas fa-search"></i> {loading ? tr("Checking...") : tr("Track Status")}
                        </button>
                    </form>

                    {error && (
                        <div className="mp-alert mp-alert-error" role="alert">
                            <i className="fas fa-exclamation-circle"></i>
                            <span>{error}</span>
                        </div>
                    )}
                </section>

                {booking && (
                    <section className="mp-card mp-card-lg" style={{ marginBottom: "1.5rem" }}>
                        <div className="mp-card-head" style={{ flexWrap: "wrap", paddingBottom: "0.9rem", borderBottom: "1px solid var(--border)" }}>
                            <div>
                                <span className="mp-badge mp-badge-gold">
                                    {tr(KIND_TEXT[booking.bookingKind] ?? booking.bookingKind)}
                                </span>
                                <h2 className="mp-section-title" style={{ marginTop: "0.5rem" }}>
                                    {tr(booking.poojaType)}
                                </h2>
                                <p className="mp-hint" style={{ wordBreak: "break-all" }}>
                                    {tr("Reference ID")}: <code>{booking.id}</code>
                                </p>
                            </div>
                            <span className={`mp-badge ${isCancelled ? "mp-badge-danger" : activeStage === "completed" ? "mp-badge-success" : "mp-badge-accent"}`}>
                                <i className={`fas ${isCancelled ? "fa-ban" : activeStage === "completed" ? "fa-check-circle" : "fa-clock"}`}></i>{" "}
                                {tr(stageLabel(activeStage ?? "requested"))}
                            </span>
                        </div>

                        <dl className="tb-meta-grid">
                            <div>
                                <dt>{tr("Pooja / Service Date")}</dt>
                                <dd>{formatDate(booking.poojaDate)}</dd>
                            </div>
                            <div>
                                <dt>{tr("Time Slot")}</dt>
                                <dd>{booking.timeSlot || "—"}</dd>
                            </div>
                            <div>
                                <dt>{tr("City")}</dt>
                                <dd>{booking.city || "—"}</dd>
                            </div>
                            <div>
                                <dt>{tr("Payment Status")}</dt>
                                <dd style={{ textTransform: "capitalize" }}>{booking.paymentStatus || tr("Pending")}</dd>
                            </div>
                            <div>
                                <dt>{tr("Requested On")}</dt>
                                <dd>{formatDate(booking.createdAt)}</dd>
                            </div>
                        </dl>

                        <h3 className="mp-summary-title">{tr("Booking Progress (All 7 Stages)")}</h3>
                        <ol className="mp-stepper tb-vertical-stepper" aria-label={tr("Booking progress steps")}>
                            {BOOKING_TRACK_STEPS.map((step, idx) => {
                                const isCancelStep = step.key === "cancelled";
                                let stepClass = "mp-step";
                                let stateTag: "current" | "cancelled" | "branch" | null = null;
                                let isDone = false;
                                let isCancelledActive = false;

                                if (isCancelled) {
                                    if (isCancelStep) {
                                        stepClass += " mp-step-cancelled";
                                        stateTag = "cancelled";
                                        isCancelledActive = true;
                                    } else if (idx === 0) {
                                        stepClass += " mp-step-done";
                                        isDone = true;
                                    } else {
                                        stepClass += " tb-step-muted";
                                    }
                                } else {
                                    if (isCancelStep) {
                                        stepClass += " tb-step-branch";
                                        stateTag = "branch";
                                    } else if (idx < activeIndex) {
                                        stepClass += " mp-step-done";
                                        isDone = true;
                                    } else if (idx === activeIndex) {
                                        stepClass += " mp-step-active";
                                        stateTag = "current";
                                    }
                                }

                                return (
                                    <li key={step.key} className={`${stepClass} tb-step-row`}>
                                        <span className="mp-step-num" aria-hidden="true" style={{ flexShrink: 0 }}>
                                            {isDone ? (
                                                <i className="fas fa-check"></i>
                                            ) : isCancelledActive ? (
                                                <i className="fas fa-times"></i>
                                            ) : (
                                                idx + 1
                                            )}
                                        </span>
                                        <div style={{ minWidth: 0, flex: 1 }}>
                                            <div className="tb-step-head">
                                                <span className="mp-step-title">{tr(step.label)}</span>
                                                {stateTag === "current" && (
                                                    <span className="mp-badge mp-badge-accent">{tr("Current")}</span>
                                                )}
                                                {stateTag === "cancelled" && (
                                                    <span className="mp-badge mp-badge-danger">{tr("Cancelled")}</span>
                                                )}
                                                {stateTag === "branch" && (
                                                    <span className="mp-badge mp-badge-muted">{tr("Only if cancelled")}</span>
                                                )}
                                            </div>
                                            <p className="mp-step-desc">{tr(step.desc)}</p>
                                        </div>
                                    </li>
                                );
                            })}
                        </ol>

                        <div className="mp-inline-actions" style={{ marginTop: "0.75rem" }}>
                            <a
                                href={whatsappSupportHref()}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mp-btn mp-btn-whatsapp"
                            >
                                <i className="fab fa-whatsapp"></i> {tr("Ask Support on WhatsApp")}
                            </a>
                            <Link href="/support" className="mp-btn-ghost">
                                <i className="fas fa-headset"></i> {tr("Help & Support")}
                            </Link>
                            <Link href="/account" className="mp-btn-ghost">
                                <i className="fas fa-user"></i> {tr("My Account")}
                            </Link>
                        </div>
                    </section>
                )}

                {!booking && (
                    <section className="mp-card mp-card-lg">
                        <h2 className="mp-summary-title">{tr("7-Stage Booking Lifecycle")}</h2>
                        <ol className="mp-stepper tb-vertical-stepper">
                            {BOOKING_TRACK_STEPS.map((step, idx) => (
                                <li
                                    key={step.key}
                                    className={`mp-step tb-step-row${step.key === "cancelled" ? " tb-step-branch" : ""}`}
                                >
                                    <span className="mp-step-num" aria-hidden="true" style={{ flexShrink: 0 }}>
                                        {idx + 1}
                                    </span>
                                    <div style={{ minWidth: 0, flex: 1 }}>
                                        <div className="tb-step-head">
                                            <span className="mp-step-title">{tr(step.label)}</span>
                                            {step.key === "cancelled" && (
                                                <span className="mp-badge mp-badge-muted">{tr("If cancelled")}</span>
                                            )}
                                        </div>
                                        <p className="mp-step-desc">{tr(step.desc)}</p>
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </section>
                )}
            </main>

            <style>{`
                .tb-form {
                    display: grid !important;
                    grid-template-columns: minmax(0, 1fr) 200px auto;
                    gap: 1rem;
                    align-items: end;
                }
                .tb-submit {
                    height: 46px;
                }
                .tb-meta-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
                    gap: 0.85rem;
                    padding: 1rem;
                    border-radius: 14px;
                    background: var(--bg-subtle);
                    border: 1px solid var(--border);
                }
                .tb-meta-grid dt {
                    font-size: 0.76rem;
                    color: var(--muted);
                    margin-bottom: 0.2rem;
                }
                .tb-meta-grid dd {
                    margin: 0;
                    font-weight: 700;
                    color: var(--text);
                }
                .mp-page .mp-stepper.tb-vertical-stepper {
                    grid-template-columns: minmax(0, 1fr);
                }
                .mp-page .mp-step.tb-step-row {
                    flex-direction: row;
                    align-items: flex-start;
                    gap: 0.85rem;
                }
                .tb-step-head {
                    display: flex;
                    flex-wrap: wrap;
                    align-items: center;
                    gap: 0.45rem;
                    margin-bottom: 0.15rem;
                }
                .mp-page .mp-step.tb-step-branch {
                    border-style: dashed;
                    opacity: 0.78;
                }
                .mp-page .mp-step.tb-step-muted {
                    opacity: 0.52;
                }
                @media (max-width: 720px) {
                    .tb-form {
                        grid-template-columns: minmax(0, 1fr);
                    }
                    .tb-submit {
                        width: 100%;
                    }
                }
            `}</style>
        </div>
    );
}
