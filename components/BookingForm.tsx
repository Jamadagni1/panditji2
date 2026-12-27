"use client";
import { FormEvent, useEffect, useState } from "react";
import { loginHref, readReturnSelection } from "@/lib/booking-return";
import { useLang } from "@/lib/lang";
import { Lang, Tr, localeOf } from "@/lib/i18n/config";
import { useSiteConfig, useHomeContent } from "@/lib/site-config";
import Link from "@/components/LocalLink";
import { authCopy } from "@/lib/auth-copy";
import { payFor } from "@/lib/pay-client";

type Props = {
    pooja: string;
    onPoojaChange: (value: string) => void;
};

type BookingMode = "home" | "online";

type Booking = {
    name: string;
    phone: string;
    pooja: string;
    address: string;
    date: string;
    mode: BookingMode;
    timeSlot: string;
};

type Confirmation = {
    url: string;
    message: string;
    /** False when the booking could not be saved; the screen then offers WhatsApp and call only. */
    saved: boolean;
    reference: string | null;
    paid: boolean;
};

const TIME_SLOTS = [
    { value: "morning", label: "सुबह 6:00 – 10:00", en: "Morning 6:00 – 10:00" },
    { value: "midday", label: "दोपहर 10:00 – 2:00", en: "Midday 10:00 – 2:00" },
    { value: "evening", label: "शाम 4:00 – 8:00", en: "Evening 4:00 – 8:00" },
    { value: "flexible", label: "लचीला समय", en: "Flexible" }
] as const;

/** WhatsApp text in the customer's language, plus an English summary for the team when that is not English. */
function bookingMessage(tr: Tr, lang: Lang, { name, phone, pooja, address, date, mode, timeSlot }: Booking) {
    const formatDate = (locale: string) =>
        new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" }).format(new Date(`${date}T00:00:00`));

    const modeLabel = mode === "online" ? tr("ऑनलाइन पूजा") : tr("घर पर पूजा");
    const modeEn = mode === "online" ? "Online Video Puja" : "At Home";
    const slot = TIME_SLOTS.find((s) => s.value === timeSlot);

    let message = [
        tr("नमस्ते! मैं पूजा बुक करना चाहता हूँ:"),
        "",
        tr("*नाम:* {name}", { name }),
        tr("*फोन:* {phone}", { phone }),
        tr("*पूजा:* {pooja}", { pooja: tr(pooja) }),
        tr("*माध्यम:* {mode}", { mode: modeLabel })
    ].join("\n");
    if (address) message += `\n${tr("*लोकेशन:* {address}", { address })}`;
    if (date) message += `\n${tr("*तारीख:* {date}", { date: formatDate(localeOf(lang)) })}`;
    if (slot) message += `\n${tr("*समय:* {time}", { time: tr(slot.label) })}`;

    if (lang === "en") return message;

    message += `\n\n---\nEnglish summary: Pooja booking request\nName: ${name}\nPhone: ${phone}\nPooja: ${pooja}\nMode: ${modeEn}`;
    if (address) message += `\nLocation: ${address}`;
    if (date) message += `\nDate: ${formatDate(localeOf("en"))}`;
    if (slot) message += `\nTime slot: ${slot.en}`;
    return message;
}

export default function BookingForm({ pooja, onPoojaChange }: Props) {
    const { lang, t, tr } = useLang();
    const { whatsapp, phone_tel } = useSiteConfig();
    const { pujas, sanskaarOptions } = useHomeContent();
    const [mode, setMode] = useState<BookingMode>("home");
    const [address, setAddress] = useState("");
    const [locationStatus, setLocationStatus] = useState("");
    const [locating, setLocating] = useState(false);
    const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
    const [copyStatus, setCopyStatus] = useState("");
    const [submitting, setSubmitting] = useState(false);
    // Set after mount so the server render and client hydration match (no Date in render).
    const [minDate, setMinDate] = useState("");
    // undefined while checking, null when logged out.
    const [user, setUser] = useState<{ name: string; phone: string } | null | undefined>(undefined);

    useEffect(() => {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 5000);
        fetch("/api/auth/me", { signal: controller.signal, cache: "no-store" })
            .then((r) => (r.ok ? r.json() : { user: null }))
            .then((d) => setUser(d?.user ?? null))
            .catch(() => setUser(null))
            .finally(() => window.clearTimeout(timer));
        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, []);

    // Earliest pooja date is today in India time, matching the server check.
    useEffect(() => {
        setMinDate(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date()));
    }, []);

    // Restores the pooja chosen before a login round trip (see loginHref).
    useEffect(() => {
        const saved = readReturnSelection(["pooja"]).pooja;
        if (saved) onPoojaChange(saved);
    }, [onPoojaChange]);

    /** Port of script.js getLocation(): reverse-geocodes the browser position into the address field. */
    const getLocation = () => {
        if (locating) return;
        if (!navigator.geolocation) {
            setLocationStatus("आपके ब्राउज़र में लोकेशन की सुविधा उपलब्ध नहीं है।");
            return;
        }

        setLocationStatus("आपकी लोकेशन खोजी जा रही है...");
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
                        setLocationStatus("लोकेशन मिल गई!");
                    } else {
                        setAddress(`Lat: ${lat}, Lon: ${lon}`);
                        setLocationStatus("लोकेशन के निर्देशांक मिल गए हैं।");
                    }
                } catch {
                    setLocationStatus("पूरा पता निकालने में समस्या आई। कृपया पता स्वयं जांच लें।");
                    setAddress(`Lat: ${lat}, Lon: ${lon}`);
                }

                setLocating(false);
            },
            (err) => {
                setLocationStatus(
                    err.code === err.PERMISSION_DENIED
                        ? "लोकेशन की अनुमति नहीं मिली। कृपया पता स्वयं दर्ज करें।"
                        : "लोकेशन नहीं मिल सकी। कृपया पता स्वयं दर्ज करें।"
                );
                setLocating(false);
            },
            { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
        );
    };

    /**
     * Port of script.js booking submit. WhatsApp opens at once (inside the click, so it is not popup-blocked),
     * then the booking is saved. Success is shown only when the save worked; otherwise WhatsApp and call remain.
     */
    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (submitting) return;
        const form = new FormData(e.currentTarget);
        const name = String(form.get("fullName") ?? "");
        const phone = String(form.get("phone") ?? "");
        const poojaType = String(form.get("poojaType") ?? "");
        const date = String(form.get("poojaDate") ?? "");
        const timeSlot = String(form.get("timeSlot") ?? "");
        const website = String(form.get("website") ?? "");
        const trimmedAddress = address.trim();

        const message = bookingMessage(tr, lang, {
            name,
            phone,
            pooja: poojaType,
            address: trimmedAddress,
            date,
            mode,
            timeSlot
        });
        const whatsappUrl = `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`;

        setSubmitting(true);
        window.open(whatsappUrl, "_blank", "noopener,noreferrer");

        let saved: { id: string | null; reference: string | null } | null = null;
        try {
            const response = await fetch("/api/bookings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    fullName: name,
                    phone,
                    poojaType,
                    poojaDate: date,
                    address: trimmedAddress,
                    lang,
                    mode,
                    bookingKind: mode === "online" ? "online_puja" : "home",
                    customerTimezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                    website,
                    ...(timeSlot ? { timeSlot } : {})
                })
            });
            const data = await response.json().catch(() => null);
            if (!response.ok || !data?.ok) throw new Error(`booking save ${response.status}`);
            saved = {
                id: typeof data.id === "string" ? data.id : null,
                reference: typeof data.reference === "string" ? data.reference : null
            };
        } catch (error) {
            console.error(error);
        }

        // Online payment only when the server has a verified price and the gateway is configured; otherwise a no-op.
        const paid = saved?.id ? (await payFor("booking", saved.id)) === "paid" : false;
        setConfirmation({ url: whatsappUrl, message, saved: saved !== null, reference: saved?.reference ?? null, paid });
        setCopyStatus("");
        setSubmitting(false);
    };

    const copyMessage = async () => {
        if (!confirmation) return;
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(confirmation.message);
            } else {
                const textarea = document.createElement("textarea");
                textarea.value = confirmation.message;
                textarea.setAttribute("readonly", "");
                textarea.style.position = "fixed";
                textarea.style.opacity = "0";
                document.body.appendChild(textarea);
                textarea.select();
                const copied = document.execCommand("copy");
                document.body.removeChild(textarea);
                if (!copied) throw new Error("copy failed");
            }
            setCopyStatus("संदेश कॉपी हो गया!");
        } catch {
            setCopyStatus("संदेश कॉपी नहीं हो सका। कृपया WhatsApp फिर से खोलें।");
        }
    };

    const resetBooking = () => {
        setConfirmation(null);
        setCopyStatus("");
        setLocationStatus("");
    };

    const knownPooja = pujas.some((c) => c.name === pooja) || sanskaarOptions.some(([value]) => value === pooja);
    const copy = authCopy(lang, tr);

    if (!user) {
        return (
            <section id="booking" className="booking-section section">
                <div className="container">
                    <div className="booking-card">
                        <div className="section-header">
                            <h2 className="section-title" id="booking_title">{t("booking_title", "2 मिनट में बुकिंग")}</h2>
                        </div>
                        {user === undefined ? (
                            <p className="booking-loading">{copy.loading}</p>
                        ) : (
                            <div className="booking-gate">
                                <p>{copy.loginToBook}</p>
                                <div className="booking-gate-actions">
                                    <Link className="book-btn" href={loginHref("/#booking", { pooja })}>{copy.login}</Link>
                                    <Link className="book-btn" href={loginHref("/#booking", { pooja }, true)}>{copy.signup}</Link>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </section>
        );
    }

    return (
        <section id="booking" className="booking-section section">
            <div className="container">
                <div className="booking-card">
                    <div className="section-header">
                        <h2 className="section-title" id="booking_title">{t("booking_title", "2 मिनट में बुकिंग")}</h2>
                    </div>
                    {confirmation ? (
                        <div className="booking-confirm" role="status" aria-live="polite">
                            <div className="booking-confirm-icon" aria-hidden="true">
                                <i className="fas fa-check"></i>
                            </div>
                            <h3>{confirmation.saved ? tr("आपका बुकिंग अनुरोध तैयार है") : tr("बुकिंग सहेजी नहीं जा सकी")}</h3>
                            <p>
                                {confirmation.saved
                                    ? tr("WhatsApp खुल गया है। यदि विंडो नहीं खुली या आपके पास WhatsApp नहीं है, तो नीचे दिए गए विकल्पों से संपर्क करें।")
                                    : tr("बुकिंग सहेजी नहीं जा सकी। कृपया नीचे दिए WhatsApp या कॉल विकल्प से तुरंत संपर्क करें।")}
                            </p>
                            {confirmation.reference && (
                                <p>
                                    <strong>{tr("आपकी बुकिंग संदर्भ संख्या: {reference}", { reference: confirmation.reference })}</strong>
                                </p>
                            )}
                            {confirmation.paid && <p>{tr("भुगतान प्राप्त हो गया है। धन्यवाद!")}</p>}
                            <div className="booking-confirm-actions">
                                <a
                                    href={confirmation.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="book-btn"
                                >
                                    <i className="fab fa-whatsapp"></i> {tr("WhatsApp फिर से खोलें")}
                                </a>
                                <a href={`tel:${phone_tel}`} className="booking-secondary-btn">
                                    <i className="fas fa-phone"></i> {tr("कॉल करें")}
                                </a>
                                <button
                                    type="button"
                                    className="booking-secondary-btn"
                                    onClick={copyMessage}
                                >
                                    <i className="fas fa-copy"></i> {tr("संदेश कॉपी करें")}
                                </button>
                                <button
                                    type="button"
                                    className="booking-secondary-btn"
                                    onClick={resetBooking}
                                >
                                    <i className="fas fa-redo"></i> {tr("नई पूजा बुक करें")}
                                </button>
                            </div>
                            {copyStatus && (
                                <div className="booking-copy-status" aria-live="polite">
                                    {tr(copyStatus)}
                                </div>
                            )}
                        </div>
                    ) : (
                        <form id="bookingForm" onSubmit={handleSubmit}>
                            <div className="booking-mode-toggle" role="group" aria-label={tr("पूजा का माध्यम")}>
                                <button
                                    type="button"
                                    className={`booking-mode-btn${mode === "home" ? " active" : ""}`}
                                    aria-pressed={mode === "home"}
                                    onClick={() => setMode("home")}
                                >
                                    <i className="fas fa-home" aria-hidden="true"></i> {tr("घर पर पूजा")}
                                </button>
                                <button
                                    type="button"
                                    className={`booking-mode-btn${mode === "online" ? " active" : ""}`}
                                    aria-pressed={mode === "online"}
                                    onClick={() => setMode("online")}
                                >
                                    <i className="fas fa-video" aria-hidden="true"></i> {tr("ऑनलाइन पूजा")}
                                </button>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <i className="fas fa-user"></i>
                                    <input
                                        type="text"
                                        name="fullName"
                                        defaultValue={user.name}
                                        maxLength={100}
                                        id="form_name"
                                        placeholder={t("form_name", "पूरा नाम")}
                                        required
                                    />
                                </div>
                                <div className="form-group address-container">
                                    <i className="fas fa-map-marked-alt"></i>
                                    <input
                                        type="text"
                                        id="userAddress"
                                        name="userAddress"
                                        maxLength={500}
                                        placeholder={
                                            mode === "online"
                                                ? tr("शहर या स्थान (वैकल्पिक)")
                                                : t("form_address", "पूजा का पूरा पता दर्ज करें")
                                        }
                                        value={address}
                                        onChange={(e) => setAddress(e.target.value)}
                                        required={mode === "home"}
                                    />

                                    <button
                                        type="button"
                                        className={`locate-me-btn${locating ? " fetching" : ""}`}
                                        onClick={getLocation}
                                        disabled={locating}
                                        title={tr("मेरी वर्तमान लोकेशन उपयोग करें")}
                                        aria-label={tr("मेरी वर्तमान लोकेशन उपयोग करें")}
                                    >
                                        <i className="fas fa-location-arrow"></i>
                                    </button>
                                </div>
                            </div>
                            <div id="locationStatus" className="location-status" aria-live="polite">
                                {locationStatus && tr(locationStatus)}
                            </div>
                            {mode === "online" && (
                                <p className="booking-optional-hint">
                                    {tr("ऑनलाइन पूजा के लिए घर का पता आवश्यक नहीं है — वीडियो कॉल द्वारा पूजा संपन्न कराई जाएगी।")}
                                </p>
                            )}
                            {mode === "online" && (
                                <p className="booking-optional-hint">
                                    {tr("समय भारतीय समय (IST) में है। आपका स्थानीय समय क्षेत्र भी सहेजा जाएगा।")}
                                </p>
                            )}
                            <div className="form-row">
                                <div className="form-group">
                                    <i className="fas fa-phone"></i>
                                    <input
                                        type="tel"
                                        name="phone"
                                        defaultValue={user.phone}
                                        id="form_phone"
                                        placeholder={t("form_phone", "मोबाइल नंबर")}
                                        pattern="\+?[0-9 ]{10,15}"
                                        title={tr("कम से कम 10 अंकों का मोबाइल नंबर दर्ज करें")}
                                        autoComplete="tel"
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <i className="fas fa-pray"></i>
                                    <select
                                        name="poojaType"
                                        id="form_select"
                                        required
                                        value={pooja}
                                        onChange={(e) => onPoojaChange(e.target.value)}
                                    >
                                        <option value="" id="form_select_opt">{t("form_select_opt", "पूजा प्रकार चुनें")}</option>
                                        <optgroup label={tr("पूजा-पाठ, अनुष्ठान एवं पर्व")}>
                                            {pujas.map((card) => (
                                                <option key={card.name} value={card.name} className="pooja_opt">
                                                    {tr(card.name)}
                                                </option>
                                            ))}
                                        </optgroup>
                                        <optgroup label={tr("षोडश (16) संस्कार")}>
                                            {sanskaarOptions.map(([value, text]) => (
                                                <option key={value} value={value} className="pooja_opt">
                                                    {tr(text)}
                                                </option>
                                            ))}
                                        </optgroup>
                                        {pooja && !knownPooja && <option value={pooja}>{pooja}</option>}
                                    </select>
                                </div>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <i className="fas fa-calendar"></i>
                                    <input type="date" name="poojaDate" min={minDate} />
                                </div>
                                <div className="form-group">
                                    <i className="fas fa-clock"></i>
                                    <select name="timeSlot" id="form_time_slot" defaultValue="">
                                        <option value="">{tr("पसंदीदा समय चुनें (वैकल्पिक)")}</option>
                                        {TIME_SLOTS.map((slot) => (
                                            <option key={slot.value} value={slot.value}>
                                                {tr(slot.label)}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            {/* Hidden honeypot: people never fill it, bots do. Kept off-screen and out of the tab order. */}
                            <div aria-hidden="true" style={{ height: 0, overflow: "hidden" }}>
                                <label>
                                    Website
                                    <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
                                </label>
                            </div>
                            <button type="submit" className="book-btn" id="form_btn" disabled={submitting}>
                                <i className="fab fa-whatsapp"></i> {submitting ? tr("भेजा जा रहा है...") : t("form_btn", "WhatsApp पर भेजें")}
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </section>
    );
}
