"use client";

import { useEffect, useState } from "react";
import { WHATSAPP_NUMBER } from "@/lib/utils";
import { formatLongDate } from "@/lib/panchang-data";
import { useLang } from "@/lib/lang";
import { localeOf } from "@/lib/i18n/config";
import {
    QUARTERS_2027_NOTES,
    ZODIAC_DATA,
    ZODIAC_ORDER,
    DailyTexts,
    ZodiacKey,
    ZodiacPeriod,
    getZodiacKeyByDate,
    splitQuarterNotes
} from "@/lib/horoscope-data";

type Mode = "today" | "2027";

const MIN_YEAR = 1900;
const MAX_YEAR = 2100;

const PILLARS: { icon: string; title: string; key: keyof ZodiacPeriod }[] = [
    { icon: "fas fa-briefcase", title: "करियर एवं व्यवसाय", key: "career" },
    { icon: "fas fa-coins", title: "अर्थ एवं संपत्ति", key: "finance" },
    { icon: "fas fa-people-roof", title: "परिवार एवं संबंध", key: "family" },
    { icon: "fas fa-heart-pulse", title: "स्वास्थ्य एवं ऊर्जा", key: "health" }
];

export default function HoroscopeView({ dailyTexts = {} }: { dailyTexts?: DailyTexts }) {
    const { lang, tr } = useLang();
    const [mode, setMode] = useState<Mode>("today");
    const [selectedSign, setSelectedSign] = useState<ZodiacKey | null>(null);
    const [dobSign, setDobSign] = useState<ZodiacKey | null>(null);
    const [quartersOpen, setQuartersOpen] = useState(false);
    const [today, setToday] = useState<Date | null>(null);

    useEffect(() => {
        setToday(new Date());
    }, []);

    const is2027 = mode === "2027";
    const z = selectedSign ? ZODIAC_DATA[selectedSign] : null;
    const period = z ? (is2027 ? z.y2027 : z.today) : null;
    // Today's text comes only from a reviewed, dated entry; the undated static text is never shown as today.
    const dailyText = !is2027 && selectedSign ? dailyTexts[selectedSign] : undefined;
    const periodLabel = is2027 ? "वर्ष 2027 वार्षिक राशिफल" : "आज का दैनिक राशिफल";

    const showHoroscope = (key: ZodiacKey) => {
        setSelectedSign(key);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const onDobChange = (val: string) => {
        const [y, month, day] = val.split("-").map(Number);
        const valid =
            !!val &&
            y >= MIN_YEAR &&
            y <= MAX_YEAR &&
            new Date(y, month - 1, day).getDate() === day;
        setDobSign(valid ? getZodiacKeyByDate(month, day) : null);
    };

    const consultAstroWhatsApp = () => {
        if (!selectedSign || !z) return;
        const periodText = is2027 ? tr("2027 वार्षिक राशिफल") : tr("आज का राशिफल");
        const msg = tr("नमस्ते! मुझे *{sign}* के लिए *{period}* और जन्मकुंडली परामर्श के बारे में जानकारी चाहिए।", {
            sign: tr(z.name),
            period: periodText
        });
        window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, "_blank");
    };

    const dob = dobSign ? ZODIAC_DATA[dobSign] : null;
    const quarterNotes = selectedSign ? tr(QUARTERS_2027_NOTES[selectedSign]) : "";
    // The year is highlighted separately, so the {year} placeholder is left for splitting.
    const [beforeYear, afterYear = ""] = tr("वर्ष {year} वार्षिक राशिफल").split("{year}");

    return (
        <>
            <div className="section-header">
                <h1 className="section-title">
                    {is2027 ? (
                        <>
                            {beforeYear}
                            <span className="horoscope-accent">2027</span>
                            {afterYear}
                        </>
                    ) : (
                        <>
                            {tr("राशिफल एवं")} <span className="horoscope-accent">{tr("2027 वार्षिक फल")}</span>
                        </>
                    )}
                </h1>
                <p className="section-subtitle">
                    {is2027
                        ? tr("सभी 12 राशियों के लिए वर्ष 2027 का करियर, अर्थ, परिवार, स्वास्थ्य और आध्यात्मिक मार्गदर्शन।")
                        : tr("अपनी राशि चुनें और देखें दैनिक मार्गदर्शन के साथ वर्ष 2027 का विस्तृत राशिफल।")}
                </p>
                <div className="horoscope-today-strip">
                    {today && (
                        <>
                            <i className="fas fa-calendar-check"></i> {tr("आज: {date}", { date: formatLongDate(today, localeOf(lang)) })} &nbsp;|&nbsp;{" "}
                            <i className="fas fa-star"></i> {tr("विशेष: वर्ष 2027 वार्षिक राशिफल उपलब्ध")}
                        </>
                    )}
                </div>

                <div className="horoscope-mode-bar" role="tablist">
                    <button
                        type="button"
                        role="tab"
                        className={`horoscope-mode-btn${mode === "today" ? " active" : ""}`}
                        aria-selected={mode === "today"}
                        onClick={() => setMode("today")}
                    >
                        <i className="fas fa-sun"></i> {tr("आज का राशिफल")}
                    </button>
                    <button
                        type="button"
                        role="tab"
                        className={`horoscope-mode-btn${is2027 ? " active" : ""}`}
                        aria-selected={is2027}
                        onClick={() => setMode("2027")}
                    >
                        <i className="fas fa-wand-sparkles"></i> {tr("2027 वार्षिक राशिफल")}
                    </button>
                </div>

                <div className="horoscope-dob-row">
                    <label htmlFor="dobZodiacInput" className="horoscope-dob-label">
                        {tr("अपनी जन्मतिथि से राशि जानें:")}
                    </label>
                    <input
                        type="date"
                        id="dobZodiacInput"
                        className="panchang-date-input"
                        min={`${MIN_YEAR}-01-01`}
                        max={`${MAX_YEAR}-12-31`}
                        onChange={(e) => onDobChange(e.target.value)}
                    />
                    {dob && dobSign && (
                        <span className="horoscope-dob-result">
                            {tr("आपकी राशि:")} {dob.symbol} {tr(dob.name)}
                            <button type="button" onClick={() => showHoroscope(dobSign)} className="horoscope-dob-btn">
                                {tr("राशिफल देखें")}
                            </button>
                        </span>
                    )}
                </div>
            </div>

            {z && period && selectedSign && (
                <div className="horoscope-detail-card">
                    <div className="horoscope-detail-header">
                        <div>
                            <h2 className="horoscope-detail-title">
                                {z.symbol} {tr(z.name)} — {tr(periodLabel)}
                            </h2>
                            <span className="horoscope-detail-meta">
                                {tr("राशि स्वामी: {lord} | तत्व: {element}", { lord: tr(z.lord), element: tr(z.element) })}
                            </span>
                        </div>
                        <div role="tablist" className="horoscope-tabs">
                            <button
                                type="button"
                                role="tab"
                                className={`horoscope-mode-btn${mode === "today" ? " active" : ""}`}
                                aria-selected={mode === "today"}
                                onClick={() => setMode("today")}
                            >
                                {tr("आज")}
                            </button>
                            <button
                                type="button"
                                role="tab"
                                className={`horoscope-mode-btn${is2027 ? " active" : ""}`}
                                aria-selected={is2027}
                                onClick={() => setMode("2027")}
                            >
                                2027
                            </button>
                        </div>
                    </div>

                    <p className="horoscope-summary">
                        {is2027 ? tr(period.summary) : dailyText ? tr(dailyText) : tr("आज का राशिफल जल्द प्रकाशित होगा। कृपया बाद में देखें।")}
                    </p>

                    {is2027 && (
                        <>
                            <div className="horoscope-pillars-grid">
                                {PILLARS.map((p) => (
                                    <div key={p.key} className="horoscope-pillar-box">
                                        <h4>
                                            <i className={p.icon}></i> {tr(p.title)}
                                        </h4>
                                        <p>{tr(period[p.key])}</p>
                                    </div>
                                ))}
                            </div>

                            <div className="horoscope-pillar-box horoscope-remedy-box">
                                <h4>
                                    <i className="fas fa-om"></i> {tr("आध्यात्मिक व सात्विक सुझाव")}
                                </h4>
                                <p>{tr(period.remedy)}</p>
                            </div>
                        </>
                    )}

                    <div className="horoscope-lucky-strip">
                        <div>
                            <strong className="horoscope-lucky-label">{tr("शुभ रंग:")}</strong>
                            <div className="horoscope-lucky-value">{tr(z.color)}</div>
                        </div>
                        <div>
                            <strong className="horoscope-lucky-label">{tr("शुभ अंक:")}</strong>
                            <div className="horoscope-lucky-value">{z.number}</div>
                        </div>
                        <div>
                            <strong className="horoscope-lucky-label">{tr("अनुकूल दिन")}:</strong>
                            <div className="horoscope-lucky-value">{tr(z.day)}</div>
                        </div>
                    </div>

                    <div className="horoscope-pillar-box horoscope-quarters-box">
                        <button
                            type="button"
                            aria-expanded={quartersOpen}
                            onClick={() => setQuartersOpen((open) => !open)}
                            className="horoscope-quarter-toggle"
                        >
                            <span>
                                <i className="fas fa-calendar-alt"></i> {tr("वर्ष 2027 तिमाही झलक (Q1 – Q4) — क्लिक करके देखें")}
                            </span>
                            <i className={quartersOpen ? "fas fa-chevron-up" : "fas fa-chevron-down"}></i>
                        </button>

                        {quartersOpen && (
                            <div className="horoscope-quarters-body">
                                <p>{quarterNotes}</p>
                                <div className="horoscope-quarters-grid">
                                    {splitQuarterNotes(quarterNotes).map((chunk) => (
                                        <div key={chunk} className="horoscope-quarter-chunk">
                                            {chunk}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="horoscope-footer-actions">
                        <button
                            type="button"
                            className="book-btn horoscope-cta"
                            onClick={consultAstroWhatsApp}
                        >
                            <i className="fab fa-whatsapp"></i> {tr("विस्तृत कुंडली / 2027 परामर्श लें")}
                        </button>
                        <button
                            type="button"
                            onClick={() => setSelectedSign(null)}
                            className="book-btn horoscope-cta horoscope-cta--ghost"
                        >
                            <i className="fas fa-arrow-left"></i> {tr("सभी राशियों पर वापस जाएं")}
                        </button>
                    </div>
                </div>
            )}

            <div className={`horoscope-zodiac-grid${selectedSign ? " is-hidden" : ""}`}>
                {ZODIAC_ORDER.map((key) => {
                    const item = ZODIAC_DATA[key];
                    return (
                        <div
                            key={key}
                            role="button"
                            tabIndex={0}
                            className="service-card sanskaar-card horoscope-zodiac-card"
                            onClick={() => showHoroscope(key)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    showHoroscope(key);
                                }
                            }}
                        >
                            <h3>
                                {item.symbol} {tr(item.name)}
                            </h3>
                            <span className="zodiac-meta-sub">
                                {tr("स्वामी: {lord}", { lord: tr(item.lord) })} • {tr(item.element)}
                            </span>
                            <span className="zodiac-year-pill">
                                {is2027 ? tr("2027 वार्षिक फल देखें") : tr("आज व 2027 फल देखें")}
                            </span>
                        </div>
                    );
                })}
            </div>
        </>
    );
}
