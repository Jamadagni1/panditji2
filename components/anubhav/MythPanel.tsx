"use client";
import { useMemo, useState } from "react";
import { MYTH_SHASTRA_DATA } from "@/lib/anubhav-data";

export default function MythPanel({ active }: { active: boolean }) {
    const [search, setSearch] = useState("");

    const items = useMemo(() => {
        const q = search.toLowerCase();
        return MYTH_SHASTRA_DATA.filter(
            (item) => item.myth.toLowerCase().includes(q) || item.shastra.toLowerCase().includes(q)
        );
    }, [search]);

    return (
        <div className={`exp-panel${active ? " active" : ""}`}>
            <div className="exp-card-box">
                <h2 style={{ color: "var(--gold, #FDCB6E)", marginBottom: "6px" }}>
                    <i className="fas fa-shield-heart"></i> भय-मुक्त शास्त्र स्पष्टता (प्रचलित भ्रम बनाम शास्त्र)
                </h2>
                <p style={{ color: "#cbd5e1", marginBottom: "1rem" }}>
                    अंधविश्वास और अनावश्यक डर से दूर, कर्मकांड और दैनिक धर्म के व्यावहारिक नियम:
                </p>

                <input
                    type="text"
                    className="exp-input"
                    style={{ maxWidth: "460px", marginBottom: "1.3rem" }}
                    aria-label="विषय खोजें"
                    placeholder="विषय खोजें (जैसे: खण्डित मूर्ति, गोत्र, राहुकाल, सूतक)..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />

                <div>
                    {items.length === 0 ? (
                        <p style={{ opacity: 0.8 }}>कोई मिलता-जुलता विषय नहीं मिला।</p>
                    ) : (
                        items.map((item) => (
                            <div key={item.myth} className="myth-card">
                                <div className="myth-side">
                                    <strong style={{ color: "#f87171", display: "block", marginBottom: "5px" }}>
                                        <i className="fas fa-circle-exclamation"></i> प्रचलित भ्रम / डर
                                    </strong>
                                    <p style={{ color: "#f1f5f9", lineHeight: 1.65 }}>{item.myth.replace("भ्रम: ", "")}</p>
                                </div>
                                <div className="shastra-side">
                                    <strong style={{ color: "#4ade80", display: "block", marginBottom: "5px" }}>
                                        <i className="fas fa-check-circle"></i> शास्त्रीय स्पष्टता
                                    </strong>
                                    <p style={{ color: "#f1f5f9", lineHeight: 1.65 }}>
                                        {item.shastra.replace("शास्त्र नियम: ", "")}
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
