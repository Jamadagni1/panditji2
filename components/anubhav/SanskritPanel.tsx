"use client";
import { useMemo, useState } from "react";
import { SANSKRIT_CHIPS, lookupSanskritWord } from "@/lib/anubhav-data";

export default function SanskritPanel({ active }: { active: boolean }) {
    const [word, setWord] = useState("");
    const result = useMemo(() => lookupSanskritWord(word), [word]);

    return (
        <div className={`exp-panel${active ? " active" : ""}`}>
            <div className="exp-card-box">
                <h2 style={{ color: "var(--gold, #FDCB6E)", marginBottom: "6px" }}>
                    <i className="fas fa-language"></i> संस्कृत शब्द-मूल व नाम अर्थ एक्सप्लोरर
                </h2>
                <p style={{ color: "#cbd5e1" }}>
                    किसी नाम या वैदिक शब्द के पीछे छिपी संस्कृत धातु, व्युत्पत्ति-भाव और जीवन-प्रेरणा समझें:
                </p>

                <div className="root-chips">
                    {SANSKRIT_CHIPS.map((chip) => (
                        <button key={chip} type="button" className="root-chip" onClick={() => setWord(chip)}>
                            {chip === "आर्यन / आर्य" ? "आर्य" : chip}
                        </button>
                    ))}
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginBottom: "1.2rem" }}>
                    <input
                        type="text"
                        className="exp-input"
                        style={{ flex: "1 1 260px", marginTop: 0 }}
                        aria-label="शब्द या नाम खोजें"
                        placeholder="शब्द या नाम लिखें (जैसे: अद्वैत, संकल्प, आर्य)..."
                        value={word}
                        onChange={(e) => setWord(e.target.value)}
                    />