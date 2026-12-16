"use client";
import { useLang } from "@/lib/lang";
import { FAMILY_SANSKAAR_STORIES } from "@/lib/anubhav-data";

export default function FamilyPanel({ active }: { active: boolean }) {
    const { tr } = useLang();
    return (
        <div className={`exp-panel${active ? " active" : ""}`}>
            <div className="exp-card-box">
                <h2 style={{ color: "var(--gold, #FDCB6E)", marginBottom: "6px" }}>
                    <i className="fas fa-children"></i>{" "}{tr("परिवार-अनुकूल संस्कार व बच्चों के लिए सरल अर्थ")}
                </h2>
                <p style={{ color: "#cbd5e1" }}>
                    {tr("अनुष्ठान के दौरान घर के बच्चों और युवाओं को हर संस्कार का वास्तविक जीवन-मूल्य सरल भाषा में समझाएं:")}
                </p>

                <div className="story-grid">
                    {FAMILY_SANSKAAR_STORIES.map((item) => (
                        <div key={item.title} className="story-card">
                            <h3 style={{ color: "var(--gold, #FDCB6E)", marginBottom: "8px" }}>{tr(item.title)}</h3>
                            <p style={{ color: "#e2e8f0" }}>{tr(item.essence)}</p>
                            <div className="kid-tip-pill">{tr(item.kidExplain)}</div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
