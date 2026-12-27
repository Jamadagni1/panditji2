"use client";
import { FormEvent, useState } from "react";
import Link from "@/components/LocalLink";
import { useLang } from "@/lib/lang";
import { localeOf } from "@/lib/i18n/config";
import { MOBILE_RE } from "@/components/astrology/service-booking";

export type FestivalItem = { id: string; nameEn: string; nameHi: string; date: string; pujaSlug: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** YYYY-MM for the current day in India, so the calendar opens on the right month for visitors. */
const currentMonth = (): string => {
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
    return today.slice(0, 7);
};

const shiftMonth = (month: string, delta: number): string => {
    const [y, m] = month.split("-").map(Number);
    const d = new Date(Date.UTC(y, m - 1 + delta, 1));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};

export default function FestivalsPage({ festivals }: { festivals: FestivalItem[] }) {
    const { lang, bi } = useLang();
    const [month, setMonth] = useState(currentMonth);
    const [selectedId, setSelectedId] = useState<string | null>(null);

    const [phone, setPhone] = useState("");
    const [email, setEmail] = useState("");
    const [consent, setConsent] = useState(false);
    const [status, setStatus] = useState<"idle" | "busy" | "saved" | "failed">("idle");
    const [formError, setFormError] = useState("");

    const locale = localeOf(lang);
    const [year, monthNumber] = month.split("-").map(Number);
    const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
    const firstWeekday = new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay();
    const monthFestivals = festivals.filter((f) => f.date.startsWith(month));
    const selected = festivals.find((f) => f.id === selectedId) ?? null;

    const dateLabel = (iso: string) =>
        new Intl.DateTimeFormat(locale, { weekday: "long", day: "2-digit", month: "long", year: "numeric", timeZone: "UTC" }).format(
            new Date(`${iso}T00:00:00Z`)
        );
    const monthLabel = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(
        new Date(Date.UTC(year, monthNumber - 1, 1))
    );
    const weekdayNames = Array.from({ length: 7 }, (_, i) =>
        new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" }).format(new Date(Date.UTC(2024, 0, 7 + i)))
    );

    const selectFestival = (id: string) => {
        setSelectedId(id);
        setStatus("idle");
        setFormError("");
    };

    const submitReminder = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!selected || status === "busy") return;
        const trimmedPhone = phone.trim();
        const trimmedEmail = email.trim();
        if (!consent) {
            setFormError(bi("कृपया रिमाइंडर के लिए सहमति दें।", "Please give consent to receive reminders."));
            return;
        }
        if (!trimmedPhone && !trimmedEmail) {
            setFormError(bi("मोबाइल नंबर या ईमेल में से एक लिखें।", "Enter a mobile number or an email."));
            return;
        }
        if (trimmedPhone && !MOBILE_RE.test(trimmedPhone)) {
            setFormError(bi("कृपया सही 10 अंकों का मोबाइल नंबर लिखें।", "Please enter a valid 10-digit mobile number."));
            return;
        }
        if (trimmedEmail && !EMAIL_RE.test(trimmedEmail)) {
            setFormError(bi("कृपया सही ईमेल पता लिखें।", "Please enter a valid email address."));
            return;
        }
        setFormError("");
        setStatus("busy");
        try {
            const res = await fetch("/api/festivals/reminders", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    festivalId: selected.id,
                    phone: trimmedPhone,
                    email: trimmedEmail,
                    consent: true
                })
            });
            setStatus(res.ok ? "saved" : "failed");
        } catch (error) {
            console.error("festival reminder request failed", error);
            setStatus("failed");
        }
    };

    if (festivals.length === 0) {
        return (
            <div className="festivals-page">
                <h1 className="section-title">{bi("त्योहार कैलेंडर", "Festival Calendar")}</h1>
                <p className="festivals-muted">
                    {bi("त्योहारों की पूजा तिथियां जल्द प्रकाशित की जाएंगी। कृपया बाद में देखें।", "Festival puja dates will be published soon. Please check back later.")}
                </p>
            </div>
        );
    }

    const cells: (number | null)[] = [...Array(firstWeekday).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];

    return (
        <div className="festivals-page">
            <h1 className="section-title">{bi("त्योहार कैलेंडर", "Festival Calendar")}</h1>
            <p className="section-subtitle">{bi("पूजा और व्रत की सत्यापित तिथियां, और त्योहार से पहले रिमाइंडर।", "Verified puja and vrat dates, with reminders before each festival.")}</p>

            <div className="festivals-month-nav">
                <button type="button" className="tool-tab" onClick={() => setMonth(shiftMonth(month, -1))} aria-label={bi("पिछला महीना", "Previous month")}>
                    &#8249;
                </button>
                <strong>{monthLabel}</strong>
                <button type="button" className="tool-tab" onClick={() => setMonth(shiftMonth(month, 1))} aria-label={bi("अगला महीना", "Next month")}>
                    &#8250;
                </button>
            </div>

            <div className="festivals-grid" role="grid" aria-label={monthLabel}>
                {weekdayNames.map((w) => (
                    <div key={w} className="festivals-weekday" role="columnheader">{w}</div>
                ))}
                {cells.map((day, index) => {
                    if (day === null) return <div key={`empty-${index}`} className="festivals-cell festivals-cell--empty" />;
                    const iso = `${month}-${String(day).padStart(2, "0")}`;
                    const dayFestivals = monthFestivals.filter((f) => f.date === iso);
                    return (
                        <div key={iso} className={`festivals-cell${dayFestivals.length ? " festivals-cell--has" : ""}`} role="gridcell">
                            <span className="festivals-day">{day}</span>
                            {dayFestivals.map((f) => (
                                <button key={f.id} type="button" className={`festivals-chip${selectedId === f.id ? " active" : ""}`} onClick={() => selectFestival(f.id)}>
                                    {lang === "hi" ? f.nameHi : f.nameEn}
                                </button>
                            ))}
                        </div>
                    );
                })}
            </div>

            {monthFestivals.length === 0 && <p className="festivals-muted">{bi("इस महीने कोई त्योहार नहीं।", "No festivals this month.")}</p>}

            {selected && (
                <article className="festivals-detail">
                    <h2 className="festivals-detail-title">{lang === "hi" ? selected.nameHi : selected.nameEn}</h2>
                    <p>{dateLabel(selected.date)}</p>
                    {selected.pujaSlug && (
                        <Link className="tool-tab" href={`/services/${selected.pujaSlug}`}>
                            {bi("संबंधित पूजा देखें", "View related puja")}
                        </Link>
                    )}

                    <form noValidate onSubmit={submitReminder} className="festivals-reminder">
                        <h3>{bi("त्योहार से पहले रिमाइंडर पाएं", "Get a reminder before this festival")}</h3>
                        <label className="festivals-field">
                            <span>{bi("मोबाइल नंबर", "Mobile number")}</span>
                            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" />
                        </label>
                        <label className="festivals-field">
                            <span>{bi("ईमेल", "Email")}</span>
                            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
                        </label>
                        <label className="festivals-consent">
                            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                            <span>{bi("मैं इस त्योहार के लिए रिमाइंडर संदेश पाने की सहमति देता/देती हूं।", "I agree to receive a reminder about this festival.")}</span>
                        </label>
                        {formError && <p role="alert" className="festivals-error">{formError}</p>}
                        {status === "saved" && <p role="status" className="festivals-success">{bi("रिमाइंडर सहेज लिया गया है।", "Reminder saved.")}</p>}
                        {status === "failed" && <p role="alert" className="festivals-error">{bi("रिमाइंडर सहेजा नहीं जा सका। कृपया बाद में पुनः प्रयास करें।", "Could not save the reminder. Please try again later.")}</p>}
                        <button type="submit" className="book-btn" disabled={status === "busy"}>
                            {status === "busy" ? bi("सहेजा जा रहा है...", "Saving...") : bi("रिमाइंडर सेट करें", "Set reminder")}
                        </button>
                    </form>
                </article>
            )}
        </div>
    );
}
