"use client";
import { useLang } from "@/lib/lang";
import { useState } from "react";
import { TIMELINE_GUIDES, TIMELINE_PUJA_OPTIONS, TimelinePujaKey } from "@/lib/anubhav-data";

export default function TimelinePanel({ active }: { active: boolean }) {
    const { tr } = useLang();
    const [puja, setPuja] = useState<TimelinePujaKey>("grihapravesh");

    return (
        <div className={`exp-panel${active ? " active" : ""}`}>
            <div className="exp-card-box">
                <h2>
                    <i className="fas fa-route"></i>{" "}{tr("संकल्प से पूर्णाहुति तक — अनुष्ठान भाव व भूमिका गाइड")}
                </h2>
                <p className="exp-lead" style={{ marginBottom: "16px" }}>
                    {tr("पूजा चुनें और जानें कि किस चरण में परिवार के सदस्यों की क्या भूमिका रहे और मन का भाव कैसा हो:")}
                </p>

                <div style={{ maxWidth: "420px" }}>
                    <select
                        className="exp-select"
                        aria-label={tr("पूजा चुनें")}
                        value={puja}
                        onChange={(e) => setPuja(e.target.value as TimelinePujaKey)}
                    >
                        {TIMELINE_PUJA_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>{tr(o.label)}</option>
                        ))}
                    </select>
                </div>

                <div className="timeline-grid">
                    {TIMELINE_GUIDES[puja].map((s) => (
                        <div key={s.stage} className="timeline-step-card">
                            <h4>{tr(s.stage)}</h4>
                            <p style={{ fontSize: "0.92rem", color: "var(--success)", marginBottom: "6px" }}>
                                <strong>{tr("भाव:")}</strong> {tr(s.bhava)}
                            </p>
                            <p style={{ fontSize: "0.92rem", color: "var(--text-secondary)" }}>
                                <strong style={{ color: "var(--text)" }}>{tr("परिवार की भूमिका:")}</strong> {tr(s.role)}
                            </p>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
