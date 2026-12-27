"use client";
import { FormEvent, useEffect, useState } from "react";
import { loginHref, readReturnSelection } from "@/lib/booking-return";
import Link from "@/components/LocalLink";
import SubNavbar from "@/components/SubNavbar";
import { useLang } from "@/lib/lang";
import { Lang, localeOf } from "@/lib/i18n/config";
import { useSiteConfig } from "@/lib/site-config";
import { authCopy } from "@/lib/auth-copy";
import { useCart } from "@/lib/cart";
import { PREFERRED_LANGUAGES, TIME_SLOTS } from "@/lib/pandit-booking-data";
import { ashtakootMatch, GUNA_MAX, type GunaMilan, type KootaKey } from "@/lib/kundli";

type KundliMode = "personal" | "marriage";
type ConsultMode = "online_video" | "audio_call";

type BirthDetails = {
    name: string;
    dob: string;
    birthTime: string;
    birthPlace: string;
};

type Confirmation = {
    id: string | null;
    mode: KundliMode;
    serviceTitle: string;
    pricePaise: number;
    fullName: string;
    phone: string;
    preferredLanguage: string;
    consultMode: ConsultMode;
    poojaDate: string;
    timeSlot: string;
    person1: BirthDetails;
    person2?: BirthDetails;
    questions: string;
    guna: GunaMilan | null;
};

const MODES: Record<
    KundliMode,
    {
        id: string;
        title: string;
        subtitle: string;
        badge: string;
        pricePaise: number;
        duration: string;
        icon: string;
        highlights: string[];
    }
> = {
    personal: {
        id: "svc-personal-kundli",
        title: "Personal Kundli / Janam Patri",
        subtitle: "Detailed Lagna, Rashi, Nakshatra, Dasha & life-path guidance by a verified Vedic Astrologer.",
        badge: "Janam Patri",
        pricePaise: 79900,
        duration: "30 - 40 mins consultation",
        icon: "fas fa-star-and-crescent",
        highlights: [
            "Complete Birth Chart (Lagna, Navamsha, Moon Chart)",
            "Current Mahadasha / Antardasha & upcoming transits",
            "Career, finance, health & spiritual remedy guidance",
            "PDF summary shared after consultation (on request)"
        ]
    },
    marriage: {
        id: "svc-marriage-matching",
        title: "Marriage Matching (Guna Milan)",
        subtitle: "Comprehensive 36-point Ashtakoot Gun Milan, Mangal Dosh & compatibility analysis for both partners.",
        badge: "Guna Milan",
        pricePaise: 119900,
        duration: "45 - 60 mins consultation",
        icon: "fas fa-ring",
        highlights: [
            "Ashtakoot 36 Guna Milan score & detailed breakdown",
            "Mangal Dosh, Nadi Dosh & Bhakoot Dosh verification",
            "Long-term harmony, family & financial compatibility",
            "Shubh remedies & Muhurat guidance if required"
        ]
    }
};

function formatInr(paise: number, lang: Lang): string {
    return `₹${new Intl.NumberFormat(localeOf(lang)).format(Math.round(paise / 100))}`;
}

function serializeBirthDetails(
    mode: KundliMode,
    consultMode: ConsultMode,
    person1: BirthDetails,
    person2: BirthDetails,
    questions: string
): string {
    const modeLabel = mode === "marriage" ? "Marriage Matching (Guna Milan)" : "Personal Kundli";
    const channelLabel = consultMode === "online_video" ? "Online Video Call" : "Audio Phone Call";
    const lines = [
        `Mode: ${modeLabel}`,
        `Channel: ${channelLabel}`,
        `Person 1: ${person1.name} | DOB: ${person1.dob} | Time: ${person1.birthTime || "Not sure"} | Place: ${person1.birthPlace}`
    ];
    if (mode === "marriage") {
        lines.push(
            `Person 2: ${person2.name} | DOB: ${person2.dob} | Time: ${person2.birthTime || "Not sure"} | Place: ${person2.birthPlace}`
        );
    }
    if (questions.trim()) {
        lines.push(`Questions: ${questions.trim()}`);
    }
    return lines.join("\n").slice(0, 990);
}

function buildWhatsAppMessage(c: Confirmation): string {
    const lines = [
        "Namaste! I have submitted a Kundli Consultation request:",
        "",
        `Ref: ${c.id ?? "Pending"}`,
        `Service: ${c.serviceTitle}`,
        `Fee: ₹${Math.round(c.pricePaise / 100)}`,
        `Contact: ${c.fullName} (${c.phone})`,
        `Language: ${c.preferredLanguage}`,
        `Channel: ${c.consultMode === "online_video" ? "Online Video Call" : "Audio Phone Call"}`
    ];
    if (c.poojaDate) lines.push(`Preferred Date: ${c.poojaDate}`);
    if (c.timeSlot) lines.push(`Preferred Slot: ${c.timeSlot}`);
    lines.push(
        `Person 1: ${c.person1.name}, DOB ${c.person1.dob}, Time ${c.person1.birthTime || "Not sure"}, Place ${c.person1.birthPlace}`
    );
    if (c.mode === "marriage" && c.person2) {
        lines.push(
            `Person 2: ${c.person2.name}, DOB ${c.person2.dob}, Time ${c.person2.birthTime || "Not sure"}, Place ${c.person2.birthPlace}`
        );
    }
    if (c.questions) lines.push(`Questions: ${c.questions}`);
    if (c.guna) {
        lines.push(
            `Guna Milan: ${c.guna.total}/${GUNA_MAX}${c.guna.timeApproximate ? " (approximate, birth time not given)" : ""}`
        );
    }
    lines.push("", "Note: Shared securely with permission for consultation only.");
    return lines.join("\n");
}

const EMPTY_PERSON: BirthDetails = { name: "", dob: "", birthTime: "", birthPlace: "" };

const KOOTA_LABELS: Record<KootaKey, string> = {
    varna: "Varna (ego and nature)",
    vashya: "Vashya (mutual attraction)",
    tara: "Tara (destiny and health)",
    yoni: "Yoni (physical compatibility)",
    graha: "Graha Maitri (mental compatibility)",
    gana: "Gana (temperament)",
    bhakoot: "Bhakoot (love and family welfare)",
    nadi: "Nadi (health and progeny)"
};

function GunaBreakdown({ guna }: { guna: GunaMilan }) {
    const { tr } = useLang();
    return (
        <div className="mp-summary">
            <div className="mp-summary-row kz-guna-total">
                <span>{tr("Guna Milan Score")}</span>
                <strong>
                    {guna.total} / {GUNA_MAX}
                </strong>
            </div>
            {guna.kootas.map((koota) => (
                <div className="mp-summary-row" key={koota.key}>
                    <span>{tr(KOOTA_LABELS[koota.key])}</span>
                    <strong>
                        {koota.score} / {koota.max}
                    </strong>
                </div>
            ))}
            {guna.nadiDosha && (
                <p className="mp-card-desc">
                    {tr("Nadi dosha: both partners share the same Nadi. Consult a pandit before deciding.")}
                </p>
            )}
            {guna.bhakootDosha && (
                <p className="mp-card-desc">
                    {tr("Bhakoot dosha: the Moon signs form a difficult pair. Consult a pandit before deciding.")}
                </p>
            )}
            {guna.timeApproximate && (
                <p className="mp-card-desc">
                    {tr("Birth time was not given, so the Moon is taken at 12:00 IST. Nakshatra, Tara and Nadi can be wrong.")}
                </p>
            )}
            {guna.nearBoundary && (
                <p className="mp-card-desc">
                    {tr("A Moon position is close to a nakshatra boundary, where a small error can change the result.")}
                </p>
            )}
            <p className="mp-card-desc">
                {tr("This is an approximate Guna Milan from a simplified lunar model, not a full chart. Have a pandit verify it before deciding.")}
            </p>
        </div>
    );
}

export default function KundliMatchingPage() {
    const { lang, tr } = useLang();
    const { whatsapp } = useSiteConfig();
    const { addItem, itemCount } = useCart();
    const copy = authCopy(lang, tr);

    const [mode, setMode] = useState<KundliMode>("personal");
    const [consultMode, setConsultMode] = useState<ConsultMode>("online_video");
    const [user, setUser] = useState<{ name: string; phone: string } | null | undefined>(undefined);
    const [minDate, setMinDate] = useState("");

    const [person1, setPerson1] = useState<BirthDetails>(EMPTY_PERSON);
    const [person2, setPerson2] = useState<BirthDetails>(EMPTY_PERSON);
    const [fullName, setFullName] = useState("");
    const [phone, setPhone] = useState("");
    const [preferredLanguage, setPreferredLanguage] = useState(PREFERRED_LANGUAGES[0] ?? "Hindi");
    const [poojaDate, setPoojaDate] = useState("");
    const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[1] ?? TIME_SLOTS[0] ?? "");
    const [questions, setQuestions] = useState("");

    // Restores the options chosen before a login round trip (see loginHref).
    useEffect(() => {
        const saved = readReturnSelection(["mode", "consult", "language", "date", "slot"]);
        if (saved.mode === "personal" || saved.mode === "marriage") setMode(saved.mode);
        if (saved.consult === "online_video" || saved.consult === "audio_call") setConsultMode(saved.consult);
        if (saved.language && (PREFERRED_LANGUAGES as readonly string[]).includes(saved.language)) setPreferredLanguage(saved.language);
        if (saved.date && /^\d{4}-\d{2}-\d{2}$/.test(saved.date)) setPoojaDate(saved.date);
        if (saved.slot && (TIME_SLOTS as readonly string[]).includes(saved.slot)) setTimeSlot(saved.slot);
    }, []);

    const [addedMsg, setAddedMsg] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

    const activeService = MODES[mode];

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

    const handleAddToCart = () => {
        addItem({
            id: activeService.id,
            kind: "service",
            name: activeService.title,
            subtitle: `${activeService.duration} · ${preferredLanguage} · ${
                consultMode === "online_video" ? "Video Call" : "Audio Call"
            }`,
            pricePaise: activeService.pricePaise,
            qty: 1,
            href: "/kundli-matching"
        });
        setAddedMsg(tr("Added to cart!"));
        window.setTimeout(() => setAddedMsg(""), 3000);
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (submitting) return;
        setError("");

        const p1: BirthDetails = {
            name: person1.name.trim(),
            dob: person1.dob.trim(),
            birthTime: person1.birthTime.trim(),
            birthPlace: person1.birthPlace.trim()
        };
        const p2: BirthDetails = {
            name: person2.name.trim(),
            dob: person2.dob.trim(),
            birthTime: person2.birthTime.trim(),
            birthPlace: person2.birthPlace.trim()
        };

        if (!p1.name || !p1.dob || !p1.birthPlace) {
            setError(tr("Please enter Person 1 name, date of birth, and birth place."));
            return;
        }
        if (mode === "marriage" && (!p2.name || !p2.dob || !p2.birthPlace)) {
            setError(tr("Please enter Person 2 name, date of birth, and birth place for Guna Milan."));
            return;
        }
        const trimmedName = fullName.trim();
        const trimmedPhone = phone.trim();
        if (!trimmedName || !/^\+?[0-9 ]{10,15}$/.test(trimmedPhone)) {
            setError(tr("Please enter a valid full name and 10-digit mobile number."));
            return;
        }

        let guna: GunaMilan | null = null;
        if (mode === "marriage") {
            guna = ashtakootMatch({ date: p1.dob, time: p1.birthTime }, { date: p2.dob, time: p2.birthTime });
            if (!guna) {
                setError(tr("Please enter valid birth dates (and times as HH:MM) for Guna Milan."));
                return;
            }
        }
        const serialized = serializeBirthDetails(mode, consultMode, p1, p2, questions);
        const specialInstructions = guna
            ? `${serialized}\nGuna Milan: ${guna.total}/${GUNA_MAX}`.slice(0, 1000)
            : serialized;
        const payload: Record<string, unknown> = {
            bookingKind: "kundli",
            fullName: trimmedName,
            phone: trimmedPhone,
            poojaType: activeService.title,
            address: "Online Consultation",
            lang,
            preferredLanguage,
            timeSlot,
            devoteeName: mode === "marriage" ? `${p1.name} & ${p2.name}`.slice(0, 150) : p1.name.slice(0, 150),
            specialInstructions,
            amountPaise: activeService.pricePaise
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
                throw new Error(body?.error || tr("Could not submit your Kundli request. Please try again."));
            }
            const data: { ok: boolean; id: string | null } = await res.json();
            setConfirmation({
                id: data.id ?? null,
                mode,
                serviceTitle: activeService.title,
                pricePaise: activeService.pricePaise,
                fullName: trimmedName,
                phone: trimmedPhone,
                preferredLanguage,
                consultMode,
                poojaDate,
                timeSlot,
                person1: p1,
                person2: mode === "marriage" ? p2 : undefined,
                questions: questions.trim(),
                guna
            });
        } catch (err) {
            setError(err instanceof Error ? err.message : tr("Something went wrong. Please try again."));
        } finally {
            setSubmitting(false);
        }
    };

    const handleReset = () => {
        setConfirmation(null);
        setError("");
        setQuestions("");
    };

    return (
        <div className="mp-page">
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
                    <span className="mp-crumb-current">{tr("Kundli & Marriage Matching")}</span>
                </nav>

                <section className="mp-hero">
                    <span className="mp-eyebrow">
                        <i className="fas fa-om" aria-hidden="true"></i> {tr("Jyotish & Compatibility")}
                    </span>
                    <h1 className="mp-title">{tr("Kundli & Marriage Matching")}</h1>
                    <p className="mp-subtitle">
                        {tr(
                            "Accurate Personal Janam Patri analysis and 36-point Ashtakoot Guna Milan by verified Vedic astrologers over video or phone consultation."
                        )}
                    </p>
                </section>

                {/* Privacy Assurance Note (PRD Page 8) */}
                <div className="mp-alert mp-alert-warning kz-note" role="note">
                    <i className="fas fa-shield-halved" aria-hidden="true"></i>
                    <div>
                        <strong>{tr("Privacy Assurance")}:</strong>{" "}
                        <span>
                            Kundli se judi private information secure rakhi jayegi aur sirf required permission ke saath
                            use hogi.
                        </span>
                    </div>
                </div>

                {/* Mode Toggle */}
                <div className="mp-grid-2 kz-mode-toggle" role="tablist" aria-label={tr("Select consultation mode")}>
                    {(["personal", "marriage"] as KundliMode[]).map((key) => {
                        const item = MODES[key];
                        const active = mode === key;
                        return (
                            <button
                                key={key}
                                type="button"
                                role="tab"
                                aria-selected={active}
                                className={`mp-card mp-card-interactive kz-mode-btn${active ? " mp-card-featured" : ""}`}
                                onClick={() => {
                                    setMode(key);
                                    setConfirmation(null);
                                    setError("");
                                }}
                            >
                                <div className="mp-card-head">
                                    <span className="mp-card-title kz-mode-title">
                                        <i className={item.icon} aria-hidden="true"></i>
                                        {tr(item.title)}
                                    </span>
                                    <span className={`mp-badge${active ? " mp-badge-gold" : ""}`}>
                                        {formatInr(item.pricePaise, lang)}
                                    </span>
                                </div>
                                <span className="mp-card-desc">
                                    <i className="fas fa-clock kz-clock" aria-hidden="true"></i>
                                    {tr(item.duration)}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {confirmation ? (
                    <section className="mp-card mp-card-lg mp-card-featured" aria-live="polite">
                        <div>
                            <span className="mp-badge mp-badge-success">
                                <i className="fas fa-check-circle" aria-hidden="true"></i> {tr("Booking Requested")}
                            </span>
                        </div>
                        <h2 className="mp-section-title">{tr("Your Kundli Consultation Request is Received!")}</h2>
                        <p className="mp-card-desc">
                            {tr(
                                "Our Vedic Jyotish desk will confirm your astrologer slot shortly. You can also continue on WhatsApp for faster scheduling."
                            )}
                        </p>

                        <div className="mp-summary">
                            <div className="mp-summary-row">
                                <span>{tr("Booking Reference")}</span>
                                <strong>{confirmation.id ?? tr("Assigned shortly")}</strong>
                            </div>
                            <div className="mp-summary-row">
                                <span>{tr("Service")}</span>
                                <strong>{tr(confirmation.serviceTitle)}</strong>
                            </div>
                            <div className="mp-summary-row">
                                <span>{tr("Consultation Fee")}</span>
                                <strong>
                                    {formatInr(confirmation.pricePaise, lang)} ({tr("Unpaid Request")})
                                </strong>
                            </div>
                            <div className="mp-summary-row">
                                <span>{tr("Person 1")}</span>
                                <strong className="kz-summary-value">
                                    {confirmation.person1.name} · {confirmation.person1.dob} ·{" "}
                                    {confirmation.person1.birthTime || tr("Time unknown")} ·{" "}
                                    {confirmation.person1.birthPlace}
                                </strong>
                            </div>
                            {confirmation.mode === "marriage" && confirmation.person2 && (
                                <div className="mp-summary-row">
                                    <span>{tr("Person 2")}</span>
                                    <strong className="kz-summary-value">
                                        {confirmation.person2.name} · {confirmation.person2.dob} ·{" "}
                                        {confirmation.person2.birthTime || tr("Time unknown")} ·{" "}
                                        {confirmation.person2.birthPlace}
                                    </strong>
                                </div>
                            )}
                            <div className="mp-summary-row">
                                <span>{tr("Channel & Language")}</span>
                                <strong>
                                    {confirmation.consultMode === "online_video"
                                        ? tr("Online Video Call")
                                        : tr("Audio Phone Call")}{" "}
                                    · {tr(confirmation.preferredLanguage)}
                                </strong>
                            </div>
                            {(confirmation.poojaDate || confirmation.timeSlot) && (
                                <div className="mp-summary-row">
                                    <span>{tr("Preferred Schedule")}</span>
                                    <strong>
                                        {[confirmation.poojaDate, confirmation.timeSlot].filter(Boolean).join(" · ")}
                                    </strong>
                                </div>
                            )}
                        </div>

                        {confirmation.guna && <GunaBreakdown guna={confirmation.guna} />}

                        <div className="mp-inline-actions kz-actions">
                            <a
                                href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(
                                    buildWhatsAppMessage(confirmation)
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mp-btn mp-btn-whatsapp"
                            >
                                <i className="fab fa-whatsapp" aria-hidden="true"></i> {tr("Continue on WhatsApp")}
                            </a>
                            <Link href="/track-booking" className="mp-btn-ghost">
                                <i className="fas fa-location-dot" aria-hidden="true"></i> {tr("Track Booking")}
                            </Link>
                            <button type="button" className="mp-btn-ghost" onClick={handleReset}>
                                <i className="fas fa-plus" aria-hidden="true"></i> {tr("New Request")}
                            </button>
                        </div>
                    </section>
                ) : (
                    <div className="mp-split">
                        {/* Left / Main: Birth Details & Consultation Form */}
                        <section className="mp-card mp-card-lg">
                            <form className="mp-form" onSubmit={handleSubmit}>
                                <div>
                                    <h2 className="mp-section-title">
                                        {tr("Birth Details & Consultation Preferences")}
                                    </h2>
                                    <p className="mp-section-sub">
                                        {tr(
                                            "Provide accurate birth date, time, and birthplace for precise planetary calculations."
                                        )}
                                    </p>
                                </div>

                                <fieldset className="kundli-fieldset">
                                    <legend>
                                        {mode === "marriage"
                                            ? tr("Person 1 (Bride / Groom)")
                                            : tr("Person Details")}
                                    </legend>
                                    <div className="mp-form-grid">
                                        <label className="mp-field">
                                            <span className="mp-label">{tr("Full Name")} *</span>
                                            <input
                                                className="mp-input"
                                                type="text"
                                                required
                                                maxLength={100}
                                                value={person1.name}
                                                onChange={(e) => setPerson1({ ...person1, name: e.target.value })}
                                                placeholder={tr("Enter full name")}
                                            />
                                        </label>
                                        <label className="mp-field">
                                            <span className="mp-label">{tr("Date of Birth")} *</span>
                                            <input
                                                className="mp-input"
                                                type="date"
                                                required
                                                value={person1.dob}
                                                onChange={(e) => setPerson1({ ...person1, dob: e.target.value })}
                                            />
                                        </label>
                                        <label className="mp-field">
                                            <span className="mp-label">{tr("Time of Birth (Optional)")}</span>
                                            <input
                                                className="mp-input"
                                                type="time"
                                                value={person1.birthTime}
                                                onChange={(e) =>
                                                    setPerson1({ ...person1, birthTime: e.target.value })
                                                }
                                            />
                                        </label>
                                        <label className="mp-field">
                                            <span className="mp-label">{tr("Place of Birth")} *</span>
                                            <input
                                                className="mp-input"
                                                type="text"
                                                required
                                                maxLength={120}
                                                value={person1.birthPlace}
                                                onChange={(e) =>
                                                    setPerson1({ ...person1, birthPlace: e.target.value })
                                                }
                                                placeholder={tr("City, State")}
                                            />
                                        </label>
                                    </div>
                                </fieldset>

                                {mode === "marriage" && (
                                    <fieldset className="kundli-fieldset">
                                        <legend>{tr("Person 2 (Partner Details)")}</legend>
                                        <div className="mp-form-grid">
                                            <label className="mp-field">
                                                <span className="mp-label">{tr("Full Name")} *</span>
                                                <input
                                                    className="mp-input"
                                                    type="text"
                                                    required
                                                    maxLength={100}
                                                    value={person2.name}
                                                    onChange={(e) => setPerson2({ ...person2, name: e.target.value })}
                                                    placeholder={tr("Enter partner full name")}
                                                />
                                            </label>
                                            <label className="mp-field">
                                                <span className="mp-label">{tr("Date of Birth")} *</span>
                                                <input
                                                    className="mp-input"
                                                    type="date"
                                                    required
                                                    value={person2.dob}
                                                    onChange={(e) => setPerson2({ ...person2, dob: e.target.value })}
                                                />
                                            </label>
                                            <label className="mp-field">
                                                <span className="mp-label">{tr("Time of Birth (Optional)")}</span>
                                                <input
                                                    className="mp-input"
                                                    type="time"
                                                    value={person2.birthTime}
                                                    onChange={(e) =>
                                                        setPerson2({ ...person2, birthTime: e.target.value })
                                                    }
                                                />
                                            </label>
                                            <label className="mp-field">
                                                <span className="mp-label">{tr("Place of Birth")} *</span>
                                                <input
                                                    className="mp-input"
                                                    type="text"
                                                    required
                                                    maxLength={120}
                                                    value={person2.birthPlace}
                                                    onChange={(e) =>
                                                        setPerson2({ ...person2, birthPlace: e.target.value })
                                                    }
                                                    placeholder={tr("City, State")}
                                                />
                                            </label>
                                        </div>
                                    </fieldset>
                                )}

                                <fieldset className="kundli-fieldset">
                                    <legend>{tr("Consultation Settings & Contact")}</legend>
                                    <div className="mp-form-grid">
                                        <div className="mp-field mp-field-full">
                                            <span className="mp-label">{tr("Call / Online Mode")}</span>
                                            <div className="mp-radio-grid">
                                                <label
                                                    className={`mp-radio-card${
                                                        consultMode === "online_video" ? " mp-radio-card-active" : ""
                                                    }`}
                                                >
                                                    <input
                                                        type="radio"
                                                        name="consultMode"
                                                        checked={consultMode === "online_video"}
                                                        onChange={() => setConsultMode("online_video")}
                                                    />
                                                    <i className="fas fa-video" aria-hidden="true"></i>{" "}
                                                    {tr("Online Video Call")}
                                                </label>
                                                <label
                                                    className={`mp-radio-card${
                                                        consultMode === "audio_call" ? " mp-radio-card-active" : ""
                                                    }`}
                                                >
                                                    <input
                                                        type="radio"
                                                        name="consultMode"
                                                        checked={consultMode === "audio_call"}
                                                        onChange={() => setConsultMode("audio_call")}
                                                    />
                                                    <i className="fas fa-phone" aria-hidden="true"></i>{" "}
                                                    {tr("Audio Phone Call")}
                                                </label>
                                            </div>
                                        </div>

                                        <label className="mp-field">
                                            <span className="mp-label">{tr("Preferred Language")}</span>
                                            <select
                                                className="mp-select"
                                                value={preferredLanguage}
                                                onChange={(e) => setPreferredLanguage(e.target.value)}
                                            >
                                                {PREFERRED_LANGUAGES.map((l) => (
                                                    <option key={l} value={l}>
                                                        {tr(l)}
                                                    </option>
                                                ))}
                                            </select>
                                        </label>
                                        <label className="mp-field">
                                            <span className="mp-label">{tr("Preferred Date (Optional)")}</span>
                                            <input
                                                className="mp-input"
                                                type="date"
                                                min={minDate || undefined}
                                                value={poojaDate}
                                                onChange={(e) => setPoojaDate(e.target.value)}
                                            />
                                        </label>
                                        <label className="mp-field">
                                            <span className="mp-label">{tr("Preferred Time Slot")}</span>
                                            <select
                                                className="mp-select"
                                                value={timeSlot}
                                                onChange={(e) => setTimeSlot(e.target.value)}
                                            >
                                                {TIME_SLOTS.map((slot) => (
                                                    <option key={slot} value={slot}>
                                                        {slot}
                                                    </option>
                                                ))}
                                            </select>
                                        </label>
                                        <label className="mp-field">
                                            <span className="mp-label">{tr("Contact Name")} *</span>
                                            <input
                                                className="mp-input"
                                                type="text"
                                                required
                                                maxLength={100}
                                                value={fullName}
                                                onChange={(e) => setFullName(e.target.value)}
                                                placeholder={tr("Your name")}
                                            />
                                        </label>
                                        <label className="mp-field mp-field-full">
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
                                        <label className="mp-field mp-field-full">
                                            <span className="mp-label">{tr("Specific Questions (Optional)")}</span>
                                            <textarea
                                                className="mp-textarea"
                                                rows={3}
                                                maxLength={400}
                                                value={questions}
                                                onChange={(e) => setQuestions(e.target.value)}
                                                placeholder={tr(
                                                    "Career, marriage timeline, Mangal Dosh, remedies, or any question for the astrologer..."
                                                )}
                                            />
                                        </label>
                                    </div>
                                </fieldset>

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
                                            {tr("Please login or sign up to submit your Kundli consultation request.")}
                                        </p>
                                        <div className="mp-inline-actions">
                                            <Link className="mp-btn" href={loginHref("/kundli-matching", { mode, consult: consultMode, language: preferredLanguage, date: poojaDate, slot: timeSlot })}>
                                                {copy.login}
                                            </Link>
                                            <Link
                                                className="mp-btn-ghost"
                                                href={loginHref("/kundli-matching", { mode, consult: consultMode, language: preferredLanguage, date: poojaDate, slot: timeSlot }, true)}
                                            >
                                                {copy.signup}
                                            </Link>
                                            <button type="button" className="mp-btn-ghost" onClick={handleAddToCart}>
                                                <i className="fas fa-cart-plus" aria-hidden="true"></i>{" "}
                                                {addedMsg || tr("Add to Cart")}
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="mp-inline-actions">
                                        <button type="submit" className="mp-btn" disabled={submitting}>
                                            <i className="fas fa-paper-plane" aria-hidden="true"></i>{" "}
                                            {submitting ? tr("Submitting...") : tr("Submit Consultation Request")}
                                        </button>
                                        <button type="button" className="mp-btn-ghost" onClick={handleAddToCart}>
                                            <i className="fas fa-cart-plus" aria-hidden="true"></i>{" "}
                                            {addedMsg || tr("Add to Cart")}
                                        </button>
                                        <a
                                            href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(
                                                `Namaste! I want to inquire about ${activeService.title} (${formatInr(
                                                    activeService.pricePaise,
                                                    "en"
                                                )}).`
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
                        </section>

                        {/* Right: Selected Service Summary */}
                        <aside className="mp-summary mp-summary-sticky">
                            <div>
                                <span className="mp-badge mp-badge-gold">{tr(activeService.badge)}</span>
                            </div>
                            <h2 className="mp-card-title">{tr(activeService.title)}</h2>
                            <p className="mp-card-desc">{tr(activeService.subtitle)}</p>

                            <div className="mp-summary-total">
                                <span>{tr("Consultation Fee")}</span>
                                <strong>{formatInr(activeService.pricePaise, lang)}</strong>
                            </div>
                            <div className="mp-summary-row">
                                <span>{tr("Duration")}</span>
                                <span>{tr(activeService.duration)}</span>
                            </div>
                            <div className="mp-summary-row">
                                <span>{tr("Payment")}</span>
                                <span>{tr("At confirmation (Unpaid)")}</span>
                            </div>

                            <ul className="kundli-checklist">
                                {activeService.highlights.map((item) => (
                                    <li key={item}>
                                        <i className="fas fa-check" aria-hidden="true"></i>
                                        <span>{tr(item)}</span>
                                    </li>
                                ))}
                            </ul>

                            <button
                                type="button"
                                className="mp-btn-ghost mp-btn-block"
                                onClick={handleAddToCart}
                            >
                                <i className="fas fa-cart-plus" aria-hidden="true"></i>{" "}
                                {addedMsg || tr("Add to Cart")}
                            </button>
                            {addedMsg && (
                                <Link href="/cart" className="mp-btn mp-btn-sm mp-btn-block">
                                    <i className="fas fa-shopping-cart" aria-hidden="true"></i> {tr("View Cart")}
                                </Link>
                            )}
                            <p className="mp-summary-note">
                                <i className="fas fa-lock" aria-hidden="true"></i>{" "}
                                {tr("Your birth details remain strictly confidential and encrypted.")}
                            </p>
                        </aside>
                    </div>
                )}
            </main>
        </div>
    );
}
