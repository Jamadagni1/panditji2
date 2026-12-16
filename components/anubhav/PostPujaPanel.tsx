"use client";
import { useLang } from "@/lib/lang";
import { useState } from "react";
import { POST_PUJA_RESET_DATA, RESET_SITUATION_OPTIONS, ResetSituationKey } from "@/lib/anubhav-data";

export default function PostPujaPanel({ active }: { active: boolean }) {
    const { tr } = useLang();
    const [situation, setSituation] = useState<ResetSituationKey>("after_puja");

    return (
        <div className={`exp-panel${active ? " active" : ""}`}>
            <div className="exp-card-box">
                <h2 style={{ color: "var(--gold, #FDCB6E)", marginBottom: "6px" }}>
                    <i className="fas fa-leaf"></i> {tr("अनुष्ठान के बाद की सात्विक दिनचर्या (Post-Puja & Yoga Reset)")}
                </h2>
                <p style={{ color: "#cbd5e1", marginBottom: "1rem" }}>
                    {tr("अपनी वर्तमान स्थिति चुनें — पूजा, हवन या व्यस्त सप्ताह के बाद मन और शरीर को शांत रखने का सरल क्रम:")}
                </p>

                <div style={{ maxWidth: "440px" }}>
                    <select
                        className="exp-select"
                        aria-label={tr("वर्तमान स्थिति चुनें")}
                        value={situation}
                        onChange={(e) => setSituation(e.target.value as ResetSituationKey)}
                    >
                        {RESET_SITUATION_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>{tr(o.label)}</option>
                        ))}
                    </select>
                </div>

                <div className="reset-grid">
                    {POST_PUJA_RESET_DATA[situation].map((item) => (
                        <div key={item.title} className="reset-box">
                            <h4 style={{ color: "#4ade80", marginBottom: "6px" }}>
                                <i className="fas fa-spa"></i> {tr(item.title)}
                            </h4>
                            <p style={{ color: "#e2e8f0", fontSize: "0.94rem" }}>{tr(item.desc)}</p>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
