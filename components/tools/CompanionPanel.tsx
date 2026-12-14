"use client";
import { useState } from "react";
import { COMPANION_DATA, COMPANION_OPTIONS, CompanionKey } from "@/lib/tools-data";

export default function CompanionPanel({ active }: { active: boolean }) {
    const [key, setKey] = useState<CompanionKey>("grihapravesh");

    return (
        <div className={`tool-panel${active ? " active" : ""}`}>
            <h2 className="tool-heading">4. लाइव पूजा गाइड (पूजा के दौरान सरल अर्थ समझें)</h2>
            <div className="tool-control-row">
                <label htmlFor="companionSelect">पूजा चुनें:</label>
                <select
                    id="companionSelect"
                    className="tool-input"
                    value={key}
                    onChange={(e) => setKey(e.target.value as CompanionKey)}
                >
                    {COMPANION_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                </select>
            </div>
            <div className="companion-list">
                {COMPANION_DATA[key].map((item) => (
                    <div key={item.step} className="companion-item">
                        <h4>{item.step}</h4>
                        <p>{item.meaning}</p>
                    </div>
                ))}
            </div>
        </div>
    );
}
