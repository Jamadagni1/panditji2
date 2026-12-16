"use client";
import { useState } from "react";
import { useLang } from "@/lib/lang";

const BASE_URL = "https://naamin.com";

/** Naamin link picker: the letter select rewrites the open-link and the URL pill (port of updateNaaminLink). */
export default function NaaminLinkPicker() {
    const { tr } = useLang();
    const [letter, setLetter] = useState("");
    const finalUrl = letter ? `${BASE_URL}/?letter=${encodeURIComponent(letter)}` : BASE_URL;
    const pillText = letter ? finalUrl.replace("https://", "") : BASE_URL;

    return (
        <>
            <div>
                <a href={finalUrl} target="_blank" rel="noopener noreferrer" className="naamin-url-pill">
                    <i className="fas fa-globe"></i>
                    <span>{pillText}</span>
                    <i className="fas fa-arrow-up-right-from-square" style={{ fontSize: "0.95rem" }}></i>
                </a>
            </div>

            <div className="naamin-action-row">
                <a id="naaminDirectLink" href={finalUrl} target="_blank" rel="noopener noreferrer" className="naamin-main-btn shimmer">
                    <i className="fas fa-external-link-alt"></i> {tr("Naamin खोलें")}
                </a>

                <select
                    id="naaminLetterFilter"
                    aria-label={tr("अक्षर के अनुसार Naamin लिंक चुनें")}
                    className="naamin-quick-select"
                    value={letter}
                    onChange={(e) => setLetter(e.target.value)}
                >
                    <option value="">{tr("अक्षर चुनें (वैकल्पिक)")}</option>
                    <option value="a">{tr("अ / आ / इ / ई (कृत्तिका)")}</option>
                    <option value="ch">{tr("च / छ / ज / झ (पुष्य)")}</option>
                    <option value="k">{tr("क / ख / ग / घ (मृगशिरा)")}</option>
                    <option value="s">{tr("स / श / ष (शतभिषा)")}</option>
                </select>
            </div>
        </>
    );
}
