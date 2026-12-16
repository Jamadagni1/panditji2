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
                <h2 style={{ color: "var(--gold, #FDCB6E)", marginBottom: "6px" }}>
                    <i className="fas fa-route"></i>{" "}{tr("संकल्प से पूर्णाहुति तक — अनुष्ठान भाव व भूमिका गाइड")}
                </h2>
                <p style={{ color: "#cbd5e1", marginBottom: "1rem" }}>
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
                            <h4 style={{ color: "var(--gold, #FDCB6E)", marginBottom: "6px" }}>{tr(s.stage)}</h4>
                            <p style={{ fontSize: "0.9rem", color: "#4ade80", marginBottom: "6px" }}>
                                <strong>{tr("भाव:")}</strong> {tr(s.bhava)}
                            </p>
                            <p style={{ fontSize: "0.92rem", color: "#e2e8f0" }}>
                                <strong>{tr("परिवार की भूमिका:")}</strong> {tr(s.role)}
                            </p>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
