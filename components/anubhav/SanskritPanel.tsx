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
                    <a
                        href="https://naamin.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="book-btn shimmer"
                        style={{ textDecoration: "none", width: "auto", padding: "0.8rem 1.5rem" }}
                    >
                        <i className="fas fa-wand-sparkles"></i> Naamin पर 1 लाख+ नाम खोजें
                    </a>
                </div>

                <div className="root-result-box">
                    {result.kind === "none" ? (
                        <>
                            <h3 style={{ color: "#FDCB6E", marginBottom: "6px" }}>शब्द: &quot;{result.word}&quot;</h3>
                            <p>
                                यह शब्द हमारे स्थानीय संक्षिप्त कोष में अभी नहीं है। इस नाम या शब्द के विस्तृत संस्कृत अर्थ, धातु-मूल और नक्षत्र-राशि विकल्प देखने के लिए <strong>Naamin (naamin.com)</strong> पर खोजें।
                            </p>
                        </>
                    ) : (
                        <>
                            <h3 style={{ color: "#FDCB6E", marginBottom: "6px" }}>
                                {result.kind === "example" ? "उदाहरण: " : "शब्द: "}
                                {result.key}
                            </h3>
                            <p><strong>धातु व व्युत्पत्ति:</strong> {result.entry.root}</p>
                            <p><strong>शास्त्रीय अर्थ:</strong> {result.entry.meaning}</p>
                            <p><strong>जीवन-प्रेरणा:</strong> {result.entry.lifeValue}</p>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
