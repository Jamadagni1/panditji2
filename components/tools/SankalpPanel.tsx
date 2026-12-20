"use client";
import { ChangeEvent, ReactNode, useRef, useState } from "react";
import { useLang } from "@/lib/lang";
import {
    EMPTY_SANKALP,
    SANKALP_FIELDS,
    SankalpKey,
    SankalpValues,
    whatsappShareLink
} from "@/lib/tools-data";

const BLANK = "________";

/** Value wrapped in <strong> when filled, otherwise the blank line. */
function filled(value: string): ReactNode {
    return value ? <strong>{value}</strong> : BLANK;
}

export default function SankalpPanel({ active }: { active: boolean }) {
    const { tr } = useLang();
    const [values, setValues] = useState<SankalpValues>(EMPTY_SANKALP);
    /** Snapshot of the trimmed values at the time the card was generated. */
    const [card, setCard] = useState<SankalpValues | null>(null);
    const [copyStatus, setCopyStatus] = useState<{ tone: "success" | "warning"; text: string } | null>(null);
    const cardTextRef = useRef<HTMLDivElement>(null);
    const [introStart, introEnd] = tr("जो विवरण ज्ञात हो वह भरें; बाकी बॉक्स खाली छोड़ दें तो वहाँ {blank} ही रहेगा।").split("{blank}");

    const setField =
        (key: SankalpKey) =>
        (e: ChangeEvent<HTMLInputElement>) =>
            setValues((prev) => ({ ...prev, [key]: e.target.value }));

    const generate = () => {
        const snapshot = Object.fromEntries(
            Object.entries(values).map(([k, v]) => [k, v.trim()])
        ) as SankalpValues;
        setCard(snapshot);
        setCopyStatus(null);
    };

    const clearAll = () => {
        setValues(EMPTY_SANKALP);
        setCard(null);
        setCopyStatus(null);
    };

    const plainText = (): string => cardTextRef.current?.innerText.trim() ?? "";

    /** Selects the card text so the user can copy it manually when the Clipboard API is unavailable. */
    const selectCardText = () => {
        const node = cardTextRef.current;
        if (!node) return;
        const range = document.createRange();
        range.selectNodeContents(node);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
    };

    const copyText = async () => {
        const text = plainText();
        if (!text) return;
        try {
            if (!navigator.clipboard?.writeText) throw new Error("clipboard unavailable");
            await navigator.clipboard.writeText(text);
            setCopyStatus({ tone: "success", text: tr("संकल्प पाठ कॉपी हो गया है।") });
        } catch {
            selectCardText();
            setCopyStatus({ tone: "warning", text: tr("कॉपी नहीं हो सका। पाठ चुन लिया गया है, कृपया स्वयं कॉपी करें।") });
        }
    };

    const shareWhatsApp = () => {
        const text = plainText();
        if (!text) return;
        window.open(whatsappShareLink(text), "_blank");
    };

    return (
        <div className={`tool-panel${active ? " active" : ""}`}>
            <h2 className="tool-heading">{tr("3. मेरा संकल्प कार्ड (सभी विवरण बॉक्स)")}</h2>
            <p style={{ marginBottom: "1.2rem", color: "var(--text-secondary)" }}>
                {introStart}<code>{BLANK}</code>{introEnd}
            </p>

            <div className="tool-form-grid">
                {SANKALP_FIELDS.map((f) => (
                    <div key={f.key}>
                        <label htmlFor={`sankalp-${f.key}`}>{tr(f.label)}</label>
                        <input
                            id={`sankalp-${f.key}`}
                            type="text"
                            className="tool-input"
                            placeholder={tr(f.placeholder)}
                            value={values[f.key]}
                            onChange={setField(f.key)}
                        />
                    </div>
                ))}
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", marginTop: "1.2rem" }}>
                <button type="button" className="book-btn" onClick={generate}>
                    <i className="fas fa-magic"></i> {tr("संकल्प कार्ड बनाएं")}
                </button>
                <button type="button" className="tool-tab" onClick={clearAll}>
                    <i className="fas fa-eraser"></i> {tr("सभी बॉक्स साफ़ करें")}
                </button>
            </div>

            {card && (
                <div className="sankalp-card" style={{ display: "block" }}>
                    <h3 style={{ color: "var(--maroon)", marginBottom: "12px" }}>
                        <i className="fas fa-om" style={{ color: "var(--primary)" }}></i> {tr("आपका पूजा संकल्प")}
                    </h3>
                    <div ref={cardTextRef} lang="sa" dir="ltr" style={{ lineHeight: 1.9, fontSize: "1rem", color: "var(--text)" }}>
                        <p>
                            ॐ तत्सत् श्रीब्रह्मणो द्वितीयपरार्धे श्रीश्वेतवाराहकल्पे वैवस्वतमन्वन्तरे अष्टाविंशतितमे कलियुगे कलिप्रथमचरणे जम्बूद्वीपे भारतवर्षे भरतखण्डे आर्यावर्तैकदेशान्तर्गते पुण्यप्रदेशे {filled(card.city)} नगरे {filled(card.place)} स्थाने प्रवर्तमानस्याद्यब्रह्मणो द्वितीयपरार्धे श्रीश्वेतवाराहकल्पे वैवस्वतमन्वन्तरे अष्टाविंशतितमे कलियुगे कलिप्रथमचरणे {filled(card.samvatsara)} नाम संवत्सरे {filled(card.ayana)} अयने {filled(card.ritu)} ऋतौ {filled(card.masa)} मासे {filled(card.paksha)} पक्षे {filled(card.tithi)} तिथौ {filled(card.vasara)} वासरे {filled(card.nakshatra)} नक्षत्रे {filled(card.yoga)} योगे {filled(card.karana)} करणे एवं गुणविशेषणविशिष्टायां शुभपुण्यतिथौ।
                        </p>
                        <p style={{ marginTop: "10px" }}>
                            {card.gotra ? <strong>{card.gotra}</strong> : <strong>कश्यप</strong>} गोत्रोत्पन्नः अहं <strong>{card.name || "यजमान"}</strong> सपरिवारः मम आत्मनः श्रुतिस्मृतिपुराणोक्तफलप्राप्त्यर्थं सकलपापक्षयपूर्वकं सर्वारिष्टनिवारणार्थम्, आयुरारोग्यैश्वर्याभिवृद्ध्यर्थं, धर्मार्थकाममोक्षचतुर्विधपुरुषार्थसिद्ध्यर्थं, श्रीपरमेश्वरप्रीत्यर्थं, श्रीसाम्बसदाशिवप्रीत्यर्थं {filled(card.puja)} पूजा/यज्ञ/पाठ/कथा करिष्ये।
                        </p>
                    </div>
                    {!card.gotra && (
                        <p style={{ fontSize: "0.85rem", color: "var(--gold)", marginTop: "10px", fontWeight: 600 }}>
                            {tr("*शास्त्र नियम: यदि अपना गोत्र ज्ञात न हो, तो महर्षि कश्यप (कश्यप गोत्र) का उच्चारण करना सर्वमान्य है।")}
                        </p>
                    )}
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginTop: "1rem" }}>
                        <button type="button" className="tool-tab" onClick={copyText}>
                            <i className="fas fa-copy"></i> {tr("पाठ कॉपी करें")}
                        </button>
                        <button type="button" className="book-btn" onClick={shareWhatsApp}>
                            <i className="fab fa-whatsapp"></i> {tr("WhatsApp पर भेजें")}
                        </button>
                    </div>
                    {copyStatus && (
                        <div className={`sankalp-status ${copyStatus.tone}`} role="status">
                            <i className={`fas ${copyStatus.tone === "success" ? "fa-check-circle" : "fa-circle-info"}`}></i>
                            <span>{copyStatus.text}</span>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
