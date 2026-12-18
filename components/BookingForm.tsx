"use client";
import { FormEvent, useEffect, useState } from "react";
import { useLang } from "@/lib/lang";
import { Lang, Tr, localeOf } from "@/lib/i18n/config";
import { useSiteConfig, useHomeContent } from "@/lib/site-config";
import Link from "@/components/LocalLink";
import { authCopy } from "@/lib/auth-copy";

type Props = {
    pooja: string;
    onPoojaChange: (value: string) => void;
};

type Booking = { name: string; phone: string; pooja: string; address: string; date: string };

/** WhatsApp text in the customer's language, plus an English summary for the team when that is not English. */
function bookingMessage(tr: Tr, lang: Lang, { name, phone, pooja, address, date }: Booking) {
    const formatDate = (locale: string) =>
        new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" }).format(new Date(`${date}T00:00:00`));

    let message = [
        tr("नमस्ते! मैं पूजा बुक करना चाहता हूँ:"),
        "",
        tr("*नाम:* {name}", { name }),
        tr("*फोन:* {phone}", { phone }),
        tr("*पूजा:* {pooja}", { pooja: tr(pooja) })
    ].join("\n");
    if (address) message += `\n${tr("*लोकेशन:* {address}", { address })}`;
    if (date) message += `\n${tr("*तारीख:* {date}", { date: formatDate(localeOf(lang)) })}`;

    if (lang === "en") return message;

    message += `\n\n---\nEnglish summary: Pooja booking request\nName: ${name}\nPhone: ${phone}\nPooja: ${pooja}`;
    if (address) message += `\nLocation: ${address}`;
    if (date) message += `\nDate: ${formatDate(localeOf("en"))}`;
    return message;
}

export default function BookingForm({ pooja, onPoojaChange }: Props) {
    const { lang, t, tr } = useLang();
    const { whatsapp } = useSiteConfig();
    const { pujas, sanskaarOptions } = useHomeContent();
    const [address, setAddress] = useState("");
    const [locationStatus, setLocationStatus] = useState("");
    const [locating, setLocating] = useState(false);
    // Set after mount so the server render and client hydration match (no Date in render).
    const [minDate, setMinDate] = useState("");
    // undefined while checking, null when logged out.
    const [user, setUser] = useState<{ name: string; phone: string } | null | undefined>(undefined);

    useEffect(() => {
        fetch("/api/auth/me")
            .then((r) => r.json())
            .then((d) => setUser(d.user))
            .catch(() => setUser(null));
    }, []);

    useEffect(() => {
        const now = new Date();
        const pad = (n: number) => String(n).padStart(2, "0");
        setMinDate(`${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`);
    }, []);

    /** Port of script.js getLocation(): reverse-geocodes the browser position into the address field. */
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

    /** Port of script.js booking submit: saves the booking, then opens wa.me with the message. */
    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        const name = String(form.get("fullName") ?? "");
        const phone = String(form.get("phone") ?? "");
        const poojaType = String(form.get("poojaType") ?? "");
        const date = String(form.get("poojaDate") ?? "");

        const message = bookingMessage(tr, lang, { name, phone, pooja: poojaType, address, date });

        // Save without awaiting, so window.open stays inside the click and is not popup-blocked.
        // WhatsApp still carries the booking if the save fails.
        fetch("/api/bookings", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ fullName: name, phone, poojaType, poojaDate: date, address, lang }),
            keepalive: true
        })
            .then((response) => {
                if (!response.ok) throw new Error(`booking save ${response.status}`);
            })
            .catch((error) => console.error(error));

        window.open(`https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`, "_blank");
    };

    const knownPooja = pujas.some((c) => c.name === pooja) || sanskaarOptions.some(([value]) => value === pooja);
    const copy = authCopy(lang);

    if (!user) {
        return (
            <section id="booking" className="booking-section section">
                <div className="container">
                    <div className="booking-card">
                        <div className="section-header">
                            <h2 className="section-title" id="booking_title">{t("booking_title", "2 मिनट में बुकिंग")}</h2>
                        </div>
                        {user === undefined ? (
                            <p style={{ textAlign: "center" }}>{copy.loading}</p>
                        ) : (
                            <div className="booking-gate">
                                <p>{copy.loginToBook}</p>
                                <div className="booking-gate-actions">
                                    <Link className="book-btn" href="/login?next=%2F%23booking">{copy.login}</Link>
                                    <Link className="book-btn" href="/login?tab=signup&next=%2F%23booking">{copy.signup}</Link>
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
                    <form id="bookingForm" onSubmit={handleSubmit}>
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
                                    placeholder={t("form_address", "Pooja ka exact pata (Address) dalein...")}
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                    required
                                />

                                <button
                                    type="button"
                                    className={`locate-me-btn${locating ? " fetching" : ""}`}
                                    onClick={getLocation}
                                    disabled={locating}
                                    title={tr("Meri location use karein")}
                                    aria-label={tr("Meri location use karein")}
                                >
                                    <i className="fas fa-location-arrow"></i>
                                </button>
                            </div>
                        </div>
                        <div
                            id="locationStatus"
                            style={{ fontSize: "0.85rem", color: "var(--gold)", marginTop: -15, marginBottom: 20, paddingLeft: 10 }}
                        >
                            {locationStatus && tr(locationStatus)}
                        </div>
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
                        </div>
                        <button type="submit" className="book-btn shimmer" id="form_btn">
                            <i className="fab fa-whatsapp"></i> {t("form_btn", "WhatsApp पर भेजें")}
                        </button>
                    </form>
                </div>
            </div>
        </section>
    );
}
