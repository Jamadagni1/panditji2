"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import Link from "@/components/LocalLink";
import { WHATSAPP_NUMBER } from "@/lib/utils";
import {
    MUHURT_ACTIVITIES,
    MUHURT_GUIDES,
    MuhurtActivityKey,
    computePanchangData,
    formatISODate,
    formatLongDate,
    getChoghadiyaRows
} from "@/lib/panchang-data";
import { useLang } from "@/lib/lang";
import { localeOf } from "@/lib/i18n/config";

type Tab = "overview" | "muhurt" | "choghadiya";

const TABS: { key: Tab; icon: string; label: string }[] = [
    { key: "overview", icon: "fas fa-sun", label: "दैनिक पंचांग" },
    { key: "muhurt", icon: "fas fa-gem", label: "कार्य अनुसार मुहूर्त" },
    { key: "choghadiya", icon: "fas fa-clock", label: "दिन का चौघड़िया" }
];

const MIN_YEAR = 1900;
const MAX_YEAR = 2100;
const HEADING_STYLE = { color: "var(--maroon)", marginBottom: 14 };
const BOX_TEXT = { fontSize: "1.02rem", lineHeight: 2, color: "var(--text-secondary)" };
const GREEN = "var(--success)";
const RED = "var(--danger)";
const YELLOW = "var(--warning)";

type InfoRow = { label: string; value: string; color?: string };

function InfoRows({ rows }: { rows: InfoRow[] }) {
    return (
        <>
            {rows.map((row, i) => (
                <Fragment key={i}>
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
    const { lang, tr } = useLang();
    const [clock, setClock] = useState("");

    useEffect(() => {
        const updateClock = () =>
            setClock(
                new Date().toLocaleTimeString(localeOf(lang), {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                    hour12: true
                })
            );
        updateClock();
        const id = window.setInterval(updateClock, 1000);
        return () => window.clearInterval(id);
    }, [lang]);

    return clock ? (
        <>
            <i className="far fa-clock"></i> {tr("वर्तमान समय: {time}", { time: clock })}
        </>
    ) : null;
}

export default function PanchangView() {
    const { lang, tr } = useLang();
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
        const actName = MUHURT_ACTIVITIES.find((a) => a.key === activity)?.label ?? "मुहूर्त";
        const msg = tr("नमस्ते! मुझे *{date}* के संदर्भ में *{activity}* के लिए सटीक मुहूर्त व परामर्श चाहिए।", {
            date: formatLongDate(selected, localeOf(lang)),
            activity: tr(actName)
        });
        window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, "_blank");
    };

    const panelClass = (key: Tab) => `panchang-panel${tab === key ? " active" : ""}`;
    const guide = MUHURT_GUIDES[activity];
    const dateText = selected ? formatLongDate(selected, localeOf(lang)) : "";

    return (
        <>
            <div className="section-header">
                <h1 className="section-title">
                    {tr("विस्तृत")} <span style={{ color: "var(--primary)" }}>{tr("पंचांग एवं मुहूर्त")}</span>
                </h1>
                <p className="section-subtitle">
                    {tr("वर्तमान दिन की तिथि, वार, नक्षत्र, योग, करण, शुभ-अशुभ काल और कार्य अनुसार मुहूर्त मार्गदर्शन।")}
                </p>

                <div className="panchang-hero-bar">
                    <div>
                        <div className="panchang-date-live">
                            <i className="fas fa-calendar-day"></i>{" "}
                            {selected && data ? (
                                <>
                                    {dateText}{" "}
                                    <span style={{ fontSize: "0.95rem", fontWeight: 600, color: "var(--text-secondary)" }}>
                                        {tr("(विक्रम संवत् {vikram} | शक संवत् {shaka})", {
                                            vikram: data.vikramSamvat,
                                            shaka: data.shakaSamvat
                                        })}
                                    </span>
                                </>
                            ) : (
                                tr("लोड हो रहा है...")
                            )}
                        </div>
                        <div style={{ fontSize: "0.92rem", color: "var(--muted)", marginTop: 4 }}>
                            <LiveClock />
                        </div>
                    </div>

                    <div className="panchang-controls">
                        <label htmlFor="panchangDateInput" className="panchang-date-label">
                            {tr("तिथि चुनें:")}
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
                            <i className="fas fa-rotate-left"></i> {tr("आज की तिथि")}
                        </button>
                    </div>
                </div>
            </div>

            <div className="panchang-subtabs" role="tablist">
                {TABS.map((t) => (
                    <button
                        key={t.key}
                        id={`panchang-tab-${t.key}`}
                        type="button"
                        role="tab"
                        className={`panchang-subtab${tab === t.key ? " active" : ""}`}
                        aria-selected={tab === t.key}
                        aria-controls={`panchang-panel-${t.key}`}
                        onClick={() => setTab(t.key)}
                    >
                        <i className={t.icon}></i> {tr(t.label)}
                    </button>
                ))}
            </div>

            <div
                id="panchang-panel-overview"
                role="tabpanel"
                aria-labelledby="panchang-tab-overview"
                className={panelClass("overview")}
                hidden={tab !== "overview"}
            >
                <div className="panchang-cards-grid">
                    <div className="service-card">
                        <div className="service-icon"><i className="fas fa-sun"></i></div>
                        <h3 style={HEADING_STYLE}>{tr("सूर्य और चंद्र")}</h3>
                        <p style={BOX_TEXT}>
                            {data && (
                                <InfoRows
                                    rows={[
                                        { label: tr("सूर्योदय"), value: data.sunrise },
                                        { label: tr("सूर्यास्त"), value: data.sunset },
                                        { label: tr("चन्द्रोदय"), value: data.moonrise },
                                        { label: tr("चन्द्रास्त"), value: data.moonset },
                                        { label: tr("चन्द्र राशि"), value: tr(data.moonSign) }
                                    ]}
                                />
                            )}
                        </p>
                    </div>

                    <div className="service-card">
                        <div className="service-icon"><i className="fas fa-om"></i></div>
                        <h3 style={HEADING_STYLE}>{tr("पंचांग विवरण")}</h3>
                        <p style={BOX_TEXT}>
                            {data && (
                                <InfoRows
                                    rows={[
                                        { label: tr("तिथि"), value: tr(data.tithi) },
                                        { label: tr("पक्ष"), value: tr(data.paksha) },
                                        { label: tr("नक्षत्र"), value: tr(data.nakshatra) },
                                        { label: tr("योग"), value: tr(data.yoga) },
                                        { label: tr("करण"), value: tr(data.karana) }
                                    ]}
                                />
                            )}
                        </p>
                    </div>

                    <div className="service-card">
                        <div className="service-icon"><i className="fas fa-hourglass-half"></i></div>
                        <h3 style={HEADING_STYLE}>{tr("शुभ-अशुभ समय")}</h3>
                        <p style={BOX_TEXT}>
                            {data && (
                                <InfoRows
                                    rows={[
                                        { label: tr("अभिजीत मुहूर्त"), value: data.abhijit, color: GREEN },
                                        { label: tr("अमृत काल"), value: data.amrit, color: GREEN },
                                        { label: tr("राहुकाल"), value: data.rahu, color: RED },
                                        { label: tr("यमगण्ड"), value: data.yam, color: RED },
                                        { label: tr("गुलिक काल"), value: data.gulik, color: YELLOW }
                                    ]}
                                />
                            )}
                        </p>
                    </div>
                </div>
            </div>

            <div
                id="panchang-panel-muhurt"
                role="tabpanel"
                aria-labelledby="panchang-tab-muhurt"
                className={panelClass("muhurt")}
                hidden={tab !== "muhurt"}
            >
                <div className="muhurt-selector-box">
                    <h3 style={{ color: "var(--maroon)" }}>
                        <i className="fas fa-compass" style={{ color: "var(--primary)" }}></i> {tr("किस कार्य के लिए मुहूर्त देखना चाहते हैं?")}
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
                                {tr(a.label)}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="muhurt-detail-card">
                    {selected && data && (
                        <>
                            <h3 style={{ color: "var(--maroon)", marginBottom: 10 }}>{tr(guide.title)}</h3>
                            <p>
                                <strong>{tr("चयनित तिथि संदर्भ:")}</strong> {dateText} • {tr("तिथि")}:{" "}
                                <strong>{tr(data.tithi)}</strong> • {tr("नक्षत्र")}: <strong>{tr(data.nakshatra)}</strong>
                            </p>
                            <p style={{ marginTop: 8 }}>
                                <strong>{tr("अनुकूल दिन")}:</strong> {tr(guide.goodDays)}
                            </p>
                            <p style={{ marginTop: 8 }}>
                                <strong>{tr("ध्यान रखने योग्य बात:")}</strong> {tr(guide.tips)}
                            </p>
                            <p style={{ marginTop: 8, color: GREEN }}>
                                <strong>{tr("दैनिक शुभ समय:")}</strong>{" "}
                                {tr("अभिजीत ({abhijit}) | अमृत काल ({amrit})", { abhijit: data.abhijit, amrit: data.amrit })}
                            </p>
                            <p style={{ color: RED }}>
                                <strong>{tr("वर्जित काल:")}</strong>{" "}
                                {tr("राहुकाल ({rahu}) | यमगण्ड ({yam})", { rahu: data.rahu, yam: data.yam })}
                            </p>
                        </>
                    )}
                </div>
            </div>

            <div
                id="panchang-panel-choghadiya"
                role="tabpanel"
                aria-labelledby="panchang-tab-choghadiya"
                className={panelClass("choghadiya")}
                hidden={tab !== "choghadiya"}
            >
                <div className="muhurt-selector-box">
                    <h3 style={{ color: "var(--maroon)", marginBottom: 6 }}>
                        <i className="fas fa-list-ol" style={{ color: "var(--primary)" }}></i> {tr("दिन का चौघड़िया")}
                    </h3>
                    <p style={{ color: "var(--muted)", fontSize: "0.95rem" }}>
                        {selected && tr("{date} — दिन के 8 चौघड़िया", { date: dateText })}
                    </p>
                    <div className="choghadiya-grid">
                        {selected &&
                            getChoghadiyaRows(selected.getDay()).map((row) => (
                                <div key={row.slot} className="choghadiya-item">
                                    <div style={{ fontSize: "0.88rem", color: "var(--muted)" }}>{row.slot}</div>
                                    <div
                                        className={`choghadiya-status-${row.tone}`}
                                        style={{ fontSize: "1.12rem", margin: "4px 0" }}
                                    >
                                        {tr("{name} चौघड़िया", { name: tr(row.name) })}
                                    </div>
                                    <div style={{ fontSize: "0.86rem", color: "var(--text-secondary)" }}>{tr(row.note)}</div>
                                </div>
                            ))}
                    </div>
                </div>
            </div>

            <div className="panchang-cta-strip">
                <div>
                    <h3 style={{ color: "var(--maroon)", marginBottom: 4 }}>
                        {tr("अपनी जन्मकुंडली या विशेष पूजा के लिए सटीक मुहूर्त चाहिए?")}
                    </h3>
                    <p style={{ color: "var(--text-secondary)", fontSize: "0.95rem" }}>
                        {tr("हमारे विद्वान ज्योतिषी व कर्मकांड शास्त्री आपकी तिथि, नक्षत्र और स्थान के अनुसार मार्गदर्शन दे सकते हैं।")}
                    </p>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                    <Link href="/tools" className="tool-tab" style={{ textDecoration: "none" }}>
                        <i className="fas fa-scroll"></i> {tr("संकल्प बनाएं")}
                    </Link>
                    <button type="button" className="book-btn" onClick={askMuhurtWhatsApp}>
                        <i className="fab fa-whatsapp"></i> {tr("मुहूर्त परामर्श लें")}
                    </button>
                </div>
            </div>
        </>
    );
}
