"use client";
import { useLang } from "@/lib/lang";
import { useMemo, useState } from "react";
import { SANSKRIT_CHIPS, lookupSanskritWord } from "@/lib/anubhav-data";

export default function SanskritPanel({ active }: { active: boolean }) {
    const { tr } = useLang();
    const [word, setWord] = useState("");
    const result = useMemo(() => lookupSanskritWord(word), [word]);

    const [beforeSite, afterSite = ""] = tr("यह शब्द हमारे स्थानीय संक्षिप्त कोष में अभी नहीं है। इस नाम या शब्द के विस्तृत संस्कृत अर्थ, धातु-मूल और नक्षत्र-राशि विकल्प देखने के लिए {site} पर खोजें।").split("{site}");

    return (
        <div className={`exp-panel${active ? " active" : ""}`}>
            <div className="exp-card-box">
                <h2 style={{ color: "var(--gold, #FDCB6E)", marginBottom: "6px" }}>
                    <i className="fas fa-language"></i>{" "}{tr("संस्कृत शब्द-मूल व नाम अर्थ एक्सप्लोरर")}
                </h2>
                <p style={{ color: "#cbd5e1" }}>
                    {tr("किसी नाम या वैदिक शब्द के पीछे छिपी संस्कृत धातु, व्युत्पत्ति-भाव और जीवन-प्रेरणा समझें:")}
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
                        aria-label={tr("शब्द या नाम खोजें")}
                        placeholder={tr("शब्द या नाम लिखें (जैसे: अद्वैत, संकल्प, आर्य)...")}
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
                        <i className="fas fa-wand-sparkles"></i>{" "}{tr("Naamin पर 1 लाख+ नाम खोजें")}
                    </a>
                </div>

                <div className="root-result-box">
                    {result.kind === "none" ? (
                        <>
                            <h3 style={{ color: "#FDCB6E", marginBottom: "6px" }}>{tr('शब्द: "{word}"', { word: result.word })}</h3>
                            <p>
                                {beforeSite}<strong>Naamin (naamin.com)</strong>{afterSite}
                            </p>
                        </>
                    ) : (
                        <>
                            <h3 style={{ color: "#FDCB6E", marginBottom: "6px" }}>
                                {tr(result.kind === "example" ? "उदाहरण: {word}" : "शब्द: {word}", { word: result.key })}
                            </h3>
                            <p><strong>{tr("धातु व व्युत्पत्ति:")}</strong> {tr(result.entry.root)}</p>
                            <p><strong>{tr("शास्त्रीय अर्थ:")}</strong> {tr(result.entry.meaning)}</p>
                            <p><strong>{tr("जीवन-प्रेरणा:")}</strong> {tr(result.entry.lifeValue)}</p>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
