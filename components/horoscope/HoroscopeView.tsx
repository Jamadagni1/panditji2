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
    ZodiacKey,
    ZodiacPeriod,
    getZodiacKeyByDate,
    splitQuarterNotes
} from "@/lib/horoscope-data";

type Mode = "today" | "2027";

const ACCENT = { color: "var(--primary)" };
const GOLD = "var(--gold)";
const MIN_YEAR = 1900;
const MAX_YEAR = 2100;

const PILLARS: { icon: string; title: string; key: keyof ZodiacPeriod }[] = [
    { icon: "fas fa-briefcase", title: "करियर एवं व्यवसाय", key: "career" },
    { icon: "fas fa-coins", title: "अर्थ एवं संपत्ति", key: "finance" },
    { icon: "fas fa-people-roof", title: "परिवार एवं संबंध", key: "family" },
    { icon: "fas fa-heart-pulse", title: "स्वास्थ्य एवं ऊर्जा", key: "health" }
];

const QUARTER_TOGGLE_STYLE = {
    width: "100%",
    background: "none",
    border: "none",
    color: "var(--success)",
    fontSize: "1.02rem",
    fontWeight: 700,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    cursor: "pointer",
    padding: 0,
    textAlign: "left" as const
};

const DOB_BUTTON_STYLE = {
    marginLeft: 8,
    padding: "5px 12px",
    borderRadius: "var(--radius-sm)",
    border: "none",
    background: "var(--primary)",
    color: "#FFFFFF",
    fontWeight: 700,
    cursor: "pointer"
};

export default function HoroscopeView() {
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
                            <span style={ACCENT}>2027</span>
                            {afterYear}
                        </>
                    ) : (
                        <>
                            {tr("राशिफल एवं")} <span style={ACCENT}>{tr("2027 वार्षिक फल")}</span>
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

                <div
                    style={{
                        marginTop: "1.2rem",
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 10,
                        justifyContent: "center",
                        alignItems: "center"
                    }}
                >
                    <label htmlFor="dobZodiacInput" style={{ fontSize: "0.92rem", color: "var(--text-secondary)", fontWeight: 600 }}>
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
                        <span style={{ fontSize: "0.92rem", color: "var(--success)", fontWeight: 700 }}>
                            {tr("आपकी राशि:")} {dob.symbol} {tr(dob.name)}
                            <button type="button" onClick={() => showHoroscope(dobSign)} style={DOB_BUTTON_STYLE}>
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
                            <h2 style={{ color: "var(--maroon)", fontSize: "1.9rem", marginBottom: 4 }}>
                                {z.symbol} {tr(z.name)} — {tr(periodLabel)}
                            </h2>
                            <span style={{ fontSize: "0.9rem", color: "var(--muted)" }}>
                                {tr("राशि स्वामी: {lord} | तत्व: {element}", { lord: tr(z.lord), element: tr(z.element) })}
                            </span>
                        </div>
                        <div role="tablist" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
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

                    <p
                        style={{
                            fontSize: "1.06rem",
                            lineHeight: 1.85,
                            color: "var(--text)",
                            marginBottom: "1.5rem",
                            textAlign: "left"
                        }}
                    >
                        {tr(period.summary)}
                    </p>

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

                    <div
                        className="horoscope-pillar-box"
                        style={{
                            marginBottom: "1.2rem",
                            background: "var(--surface-2)",
                            borderColor: "var(--border-strong)"
                        }}
                    >
                        <h4>
                            <i className="fas fa-om"></i> {tr("आध्यात्मिक व सात्विक सुझाव")}
                        </h4>
                        <p>{tr(period.remedy)}</p>
                    </div>

                    <div className="horoscope-lucky-strip">
                        <div>
                            <strong style={{ color: GOLD }}>{tr("शुभ रंग:")}</strong>
                            <div style={{ marginTop: 4 }}>{tr(z.color)}</div>
                        </div>
                        <div>
                            <strong style={{ color: GOLD }}>{tr("शुभ अंक:")}</strong>
                            <div style={{ marginTop: 4 }}>{z.number}</div>
                        </div>
                        <div>
                            <strong style={{ color: GOLD }}>{tr("अनुकूल दिन")}:</strong>
                            <div style={{ marginTop: 4 }}>{tr(z.day)}</div>
                        </div>
                    </div>

                    <div
                        className="horoscope-pillar-box"
                        style={{ marginTop: "1.1rem", borderColor: "rgba(21, 128, 61, 0.3)" }}
                    >
                        <button
                            type="button"
                            aria-expanded={quartersOpen}
                            onClick={() => setQuartersOpen((open) => !open)}
                            style={QUARTER_TOGGLE_STYLE}
                        >
                            <span>
                                <i className="fas fa-calendar-alt"></i> {tr("वर्ष 2027 तिमाही झलक (Q1 – Q4) — क्लिक करके देखें")}
                            </span>
                            <i className={quartersOpen ? "fas fa-chevron-up" : "fas fa-chevron-down"}></i>
                        </button>

                        {quartersOpen && (
                            <div
                                style={{
                                    marginTop: "0.9rem",
                                    paddingTop: "0.8rem",
                                    borderTop: "1px solid var(--border)"
                                }}
                            >
                                <p>{quarterNotes}</p>
                                <div
                                    style={{
                                        display: "grid",
                                        gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                                        gap: "0.75rem",
                                        marginTop: "0.9rem"
                                    }}
                                >
                                    {splitQuarterNotes(quarterNotes).map((chunk) => (
                                        <div
                                            key={chunk}
                                            style={{
                                                background: "var(--success-soft)",
                                                border: "1px solid rgba(21, 128, 61, 0.25)",
                                                borderRadius: "var(--radius-sm)",
                                                padding: "0.8rem",
                                                fontSize: "0.88rem",
                                                color: "var(--text)",
                                                lineHeight: 1.55
                                            }}
                                        >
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
                            className="book-btn"
                            style={{ width: "auto", padding: "0.95rem 2rem" }}
                            onClick={consultAstroWhatsApp}
                        >
                            <i className="fab fa-whatsapp"></i> {tr("विस्तृत कुंडली / 2027 परामर्श लें")}
                        </button>
                        <button
                            type="button"
                            onClick={() => setSelectedSign(null)}
                            className="book-btn"
                            style={{
                                width: "auto",
                                padding: "0.95rem 2rem",
                                background: "var(--surface)",
                                color: "var(--text)",
                                borderColor: "var(--border-strong)"
                            }}
                        >
                            <i className="fas fa-arrow-left"></i> {tr("सभी राशियों पर वापस जाएं")}
                        </button>
                    </div>
                </div>
            )}

            <div
                className="horoscope-zodiac-grid"
                style={{ display: selectedSign ? "none" : "grid" }}
            >
                {ZODIAC_ORDER.map((key) => {
                    const item = ZODIAC_DATA[key];
                    return (
                        <div
                            key={key}
                            role="button"
                            tabIndex={0}
                            className="service-card sanskaar-card"
                            style={{ cursor: "pointer" }}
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
