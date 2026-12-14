"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { WHATSAPP_NUMBER } from "@/lib/utils";
import {
    HINDI_DAYS,
    MUHURT_ACTIVITIES,
    MUHURT_GUIDES,
    MuhurtActivityKey,
    computePanchangData,
    formatHindiDate,
    formatISODate,
    getChoghadiyaRows
} from "@/lib/panchang-data";

type Tab = "overview" | "muhurt" | "choghadiya";

const TABS: { key: Tab; icon: string; label: string }[] = [
    { key: "overview", icon: "fas fa-sun", label: "दैनिक पंचांग" },
    { key: "muhurt", icon: "fas fa-gem", label: "कार्य अनुसार मुहूर्त" },
    { key: "choghadiya", icon: "fas fa-clock", label: "दिन का चौघड़िया" }
];

const MIN_YEAR = 1900;
const MAX_YEAR = 2100;
const GOLD_HEADING = { color: "var(--gold)", marginBottom: 14 };
const BOX_TEXT = { fontSize: "1.05rem", lineHeight: 2 };
const GREEN = "#4ade80";
const RED = "#f87171";
const YELLOW = "#FDCB6E";

type InfoRow = { label: string; value: string; color?: string };

function InfoRows({ rows }: { rows: InfoRow[] }) {
    return (
        <>
            {rows.map((row, i) => (
                <Fragment key={row.label}>
                    {i > 0 && <br />}
                    <span style={row.color ? { color: row.color } : undefined}>
                        <strong>{row.label}:</strong> {row.value}
                    </span>
                </Fragment>
            ))}
        </>
    );
}

function LiveClock() {
    const [clock, setClock] = useState("");

    useEffect(() => {
        const updateClock = () =>
            setClock(
                new Date().toLocaleTimeString("hi-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                    hour12: true
                })
            );
        updateClock();
        const id = window.setInterval(updateClock, 1000);
        return () => window.clearInterval(id);
    }, []);

    return clock ? (
        <>
            <i className="far fa-clock"></i> वर्तमान समय: {clock}
        </>
    ) : null;
}

export default function PanchangView() {
    const [selected, setSelected] = useState<Date | null>(null);
    const [pickerValue, setPickerValue] = useState("");
    const [tab, setTab] = useState<Tab>("overview");
    const [activity, setActivity] = useState<MuhurtActivityKey>("grihapravesh");

    useEffect(() => {
        const init = new Date();
        setSelected(init);
        setPickerValue(formatISODate(init));
    }, []);

    const data = useMemo(() => (selected ? computePanchangData(selected) : null), [selected]);
    const isToday = selected !== null && formatISODate(selected) === formatISODate(new Date());

    const onDatePickerChange = (val: string) => {
        setPickerValue(val);
        if (!val) return;
        const [y, m, d] = val.split("-").map(Number);
        if (y < MIN_YEAR || y > MAX_YEAR) return;
        const next = new Date(y, m - 1, d);
        if (next.getDate() !== d) return;
        setSelected(next);
    };

    const resetToToday = () => {
        const now = new Date();
        setSelected(now);
        setPickerValue(formatISODate(now));
    };

    const askMuhurtWhatsApp = () => {
        if (!selected) return;
        const dateText = formatHindiDate(selected);
        const actName = MUHURT_ACTIVITIES.find((a) => a.key === activity)?.label ?? "मुहूर्त";
        const msg = `नमस्ते! मुझे *${dateText}* के संदर्भ में *${actName}* के लिए सटीक मुहूर्त व परामर्श चाहिए।`;
        window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, "_blank");
    };

    const panelClass = (key: Tab) => `panchang-panel${tab === key ? " active" : ""}`;
    const guide = MUHURT_GUIDES[activity];

    return (
        <>
            <div className="section-header">
                <h1 className="section-title">
                    विस्तृत <span style={{ color: "var(--accent, #ff6b35)" }}>पंचांग एवं मुहूर्त</span>
                </h1>
                <p className="section-subtitle">
                    वर्तमान दिन की तिथि, वार, नक्षत्र, योग, करण, शुभ-अशुभ काल और कार्य अनुसार मुहूर्त मार्गदर्शन।
                </p>

                <div className="panchang-hero-bar">
                    <div>
                        <div className="panchang-date-live">
                            <i className="fas fa-calendar-day"></i>{" "}
                            {selected && data ? (
                                <>
                                    {formatHindiDate(selected)}{" "}
                                    <span style={{ fontSize: "0.95rem", fontWeight: 600, opacity: 0.9 }}>
                                        (विक्रम संवत् {data.vikramSamvat} | शक संवत् {data.shakaSamvat})
                                    </span>
                                </>
                            ) : (
                                "लोड हो रहा है..."
                            )}
                        </div>
                        <div style={{ fontSize: "0.92rem", opacity: 0.85, marginTop: 4 }}>
                            <LiveClock />
                        </div>
                    </div>

                    <div className="panchang-controls">
                        <label htmlFor="panchangDateInput" className="panchang-date-label">
                            तिथि चुनें:
                        </label>
                        <input
                            id="panchangDateInput"
                            type="date"
                            className="panchang-date-input"
                            min={`${MIN_YEAR}-01-01`}
                            max={`${MAX_YEAR}-12-31`}
                            value={pickerValue}
                            onChange={(e) => onDatePickerChange(e.target.value)}
                        />
                        <button
                            type="button"
                            className={`panchang-subtab${isToday ? " active" : ""}`}
                            aria-pressed={isToday}
                            onClick={resetToToday}
                        >
                            <i className="fas fa-rotate-left"></i> आज की तिथि
                        </button>
                    </div>
                </div>
            </div>

            <div className="panchang-subtabs">
                {TABS.map((t) => (
                    <button
                        key={t.key}
                        type="button"
                        className={`panchang-subtab${tab === t.key ? " active" : ""}`}
                        aria-pressed={tab === t.key}
                        onClick={() => setTab(t.key)}
                    >
                        <i className={t.icon}></i> {t.label}
                    </button>
                ))}
            </div>

            <div className={panelClass("overview")}>
                <div className="panchang-cards-grid">
                    <div className="service-card">
                        <div className="service-icon"><i className="fas fa-sun"></i></div>
                        <h3 style={GOLD_HEADING}>सूर्य और चंद्र</h3>
                        <p style={BOX_TEXT}>
                            {data && (
                                <InfoRows
                                    rows={[
                                        { label: "सूर्योदय", value: data.sunrise },
                                        { label: "सूर्यास्त", value: data.sunset },
                                        { label: "चन्द्रोदय", value: data.moonrise },
                                        { label: "चन्द्रास्त", value: data.moonset },
                                        { label: "चन्द्र राशि", value: data.moonSign }
                                    ]}
                                />
                            )}
                        </p>
                    </div>

                    <div className="service-card">
                        <div className="service-icon"><i className="fas fa-om"></i></div>
                        <h3 style={GOLD_HEADING}>पंचांग विवरण</h3>
                        <p style={BOX_TEXT}>
                            {data && (
                                <InfoRows
                                    rows={[
                                        { label: "तिथि", value: data.tithi },
                                        { label: "पक्ष", value: data.paksha },
                                        { label: "नक्षत्र", value: data.nakshatra },
                                        { label: "योग", value: data.yoga },
                                        { label: "करण", value: data.karana }
                                    ]}
                                />
                            )}
                        </p>
                    </div>

                    <div className="service-card">
                        <div className="service-icon"><i className="fas fa-hourglass-half"></i></div>
                        <h3 style={GOLD_HEADING}>शुभ-अशुभ समय</h3>
                        <p style={BOX_TEXT}>
                            {data && (
                                <InfoRows
                                    rows={[
                                        { label: "अभिजीत मुहूर्त", value: data.abhijit, color: GREEN },
                                        { label: "अमृत काल", value: data.amrit, color: GREEN },
                                        { label: "राहुकाल", value: data.rahu, color: RED },
                                        { label: "यमगण्ड", value: data.yam, color: RED },
                                        { label: "गुलिक काल", value: data.gulik, color: YELLOW }
                                    ]}
                                />
                            )}
                        </p>
                    </div>
                </div>
            </div>

            <div className={panelClass("muhurt")}>
                <div className="muhurt-selector-box">
                    <h3 style={{ color: "var(--gold)" }}>
                        <i className="fas fa-compass"></i> किस कार्य के लिए मुहूर्त देखना चाहते हैं?
                    </h3>
                    <div className="muhurt-pill-group">
                        {MUHURT_ACTIVITIES.map((a) => (
                            <button
                                key={a.key}
                                type="button"
                                className={`muhurt-activity-btn${activity === a.key ? " active" : ""}`}
                                aria-pressed={activity === a.key}
                                onClick={() => setActivity(a.key)}
                            >
                                {a.label}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="muhurt-detail-card">
                    {selected && data && (
                        <>
                            <h3 style={{ color: "var(--gold)", marginBottom: 10 }}>{guide.title}</h3>
                            <p>
                                <strong>चयनित तिथि संदर्भ:</strong> {formatHindiDate(selected)} • तिथि:{" "}
                                <strong>{data.tithi}</strong> • नक्षत्र: <strong>{data.nakshatra}</strong>
                            </p>
                            <p style={{ marginTop: 8 }}>
                                <strong>अनुकूल दिन:</strong> {guide.goodDays}
                            </p>
                            <p style={{ marginTop: 8 }}>
                                <strong>ध्यान रखने योग्य बात:</strong> {guide.tips}
                            </p>
                            <p style={{ marginTop: 8, color: GREEN }}>
                                <strong>दैनिक शुभ समय:</strong> अभिजीत ({data.abhijit}) | अमृत काल ({data.amrit})
                            </p>
                            <p style={{ color: RED }}>
                                <strong>वर्जित काल:</strong> राहुकाल ({data.rahu}) | यमगण्ड ({data.yam})
                            </p>
                        </>
                    )}
                </div>
            </div>

            <div className={panelClass("choghadiya")}>
                <div className="muhurt-selector-box">
                    <h3 style={{ color: "var(--gold)", marginBottom: 6 }}>
                        <i className="fas fa-list-ol"></i> दिन का चौघड़िया
                    </h3>
                    <p style={{ opacity: 0.85, fontSize: "0.95rem" }}>
                        {selected &&
                            `${formatHindiDate(selected)} (${HINDI_DAYS[selected.getDay()]}) — दिन के 8 चौघड़िया`}
                    </p>
                    <div className="choghadiya-grid">
                        {selected &&
                            getChoghadiyaRows(selected.getDay()).map((row) => (
                                <div key={row.slot} className="choghadiya-item">
                                    <div style={{ fontSize: "0.9rem", opacity: 0.85 }}>{row.slot}</div>
                                    <div
                                        className={`choghadiya-status-${row.tone}`}
                                        style={{ fontSize: "1.15rem", margin: "4px 0" }}
                                    >
                                        {row.name} चौघड़िया
                                    </div>
                                    <div style={{ fontSize: "0.85rem", opacity: 0.9 }}>{row.note}</div>
                                </div>
                            ))}
                    </div>
                </div>
            </div>

            <div className="panchang-cta-strip">
                <div>
                    <h3 style={{ color: "var(--gold)", marginBottom: 4 }}>
                        अपनी जन्मकुंडली या विशेष पूजा के लिए सटीक मुहूर्त चाहिए?
                    </h3>
                    <p style={{ opacity: 0.88, fontSize: "0.95rem" }}>
                        हमारे विद्वान ज्योतिषी व कर्मकांड शास्त्री आपकी तिथि, नक्षत्र और स्थान के अनुसार मार्गदर्शन दे सकते हैं।
                    </p>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                    <Link href="/tools" className="tool-tab" style={{ textDecoration: "none" }}>
                        <i className="fas fa-scroll"></i> संकल्प बनाएं
                    </Link>
                    <button type="button" className="book-btn shimmer" onClick={askMuhurtWhatsApp}>
                        <i className="fab fa-whatsapp"></i> मुहूर्त परामर्श लें
                    </button>
                </div>
            </div>
        </>
    );
}
