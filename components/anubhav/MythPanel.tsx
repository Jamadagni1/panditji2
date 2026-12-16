"use client";
import { useLang } from "@/lib/lang";
import { useMemo, useState } from "react";
import { MYTH_SHASTRA_DATA } from "@/lib/anubhav-data";

export default function MythPanel({ active }: { active: boolean }) {
    const { tr } = useLang();
    const [search, setSearch] = useState("");

    const items = useMemo(() => {
        const q = search.toLowerCase();
        return MYTH_SHASTRA_DATA.map((item) => ({
            id: item.myth,
            myth: item.myth.replace("भ्रम: ", ""),
            shastra: item.shastra.replace("शास्त्र नियम: ", "")
        })).filter((item) =>
            [item.myth, item.shastra].some((text) => text.toLowerCase().includes(q) || tr(text).toLowerCase().includes(q))
        );
    }, [search, tr]);

    return (
        <div className={`exp-panel${active ? " active" : ""}`}>
            <div className="exp-card-box">
                <h2 style={{ color: "var(--gold, #FDCB6E)", marginBottom: "6px" }}>
                    <i className="fas fa-shield-heart"></i>{" "}{tr("भय-मुक्त शास्त्र स्पष्टता (प्रचलित भ्रम बनाम शास्त्र)")}
                </h2>
                <p style={{ color: "#cbd5e1", marginBottom: "1rem" }}>
                    {tr("अंधविश्वास और अनावश्यक डर से दूर, कर्मकांड और दैनिक धर्म के व्यावहारिक नियम:")}
                </p>

                <input
                    type="text"
                    className="exp-input"
                    style={{ maxWidth: "460px", marginBottom: "1.3rem" }}
                    aria-label={tr("विषय खोजें")}
                    placeholder={tr("विषय खोजें (जैसे: खण्डित मूर्ति, गोत्र, राहुकाल, सूतक)...")}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />

                <div>
                    {items.length === 0 ? (
                        <p style={{ opacity: 0.8 }}>{tr("कोई मिलता-जुलता विषय नहीं मिला।")}</p>
                    ) : (
                        items.map((item) => (
                            <div key={item.id} className="myth-card">
                                <div className="myth-side">
                                    <strong style={{ color: "#f87171", display: "block", marginBottom: "5px" }}>
                                        <i className="fas fa-circle-exclamation"></i>{" "}{tr("प्रचलित भ्रम / डर")}
                                    </strong>
                                    <p style={{ color: "#f1f5f9", lineHeight: 1.65 }}>{tr(item.myth)}</p>
                                </div>
                                <div className="shastra-side">
                                    <strong style={{ color: "#4ade80", display: "block", marginBottom: "5px" }}>
                                        <i className="fas fa-check-circle"></i>{" "}{tr("शास्त्रीय स्पष्टता")}
                                    </strong>
                                    <p style={{ color: "#f1f5f9", lineHeight: 1.65 }}>
                                        {tr(item.shastra)}
                                    </p>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
