"use client";
import { useState } from "react";
import { useLang } from "@/lib/lang";
import {
    CHECKLIST_DATA,
    CHECKLIST_PUJA_OPTIONS,
    ChecklistPujaKey,
    buildChecklistShareMessage,
    whatsappShareLink
} from "@/lib/tools-data";

export default function ChecklistPanel({ active }: { active: boolean }) {
    const { tr } = useLang();
    const [puja, setPuja] = useState<ChecklistPujaKey>("grihapravesh");
    const data = CHECKLIST_DATA[puja];

    return (
        <div className={`tool-panel${active ? " active" : ""}`}>
            <h2 className="tool-heading">{tr("1. घर की तैयारी चेकलिस्ट (पूजा से 1 दिन पहले)")}</h2>
            <div className="tool-control-row">
                <label htmlFor="checklistPujaSelect">{tr("पूजा चुनें:")}</label>
                <select
                    id="checklistPujaSelect"
                    className="tool-input"
                    value={puja}
                    onChange={(e) => setPuja(e.target.value as ChecklistPujaKey)}
                >
                    {CHECKLIST_PUJA_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>{tr(o.label)}</option>
                    ))}
                </select>
            </div>
            <div className="checklist-grid">
                <div className="checklist-box">
                    <h3><i className="fas fa-box-open"></i> {tr("हम लाएंगे (सामग्री किट में शामिल)")}</h3>
                    <ul className="checklist-ul">
                        {data.kit.map((item) => (
                            <li key={item}>
                                <i className="fas fa-check-circle" style={{ color: "#4cd137" }}></i> {tr(item)}
                            </li>
                        ))}
                    </ul>
                </div>
                <div className="checklist-box">
                    <h3><i className="fas fa-home"></i> {tr("आपको घर पर रखना है (ताज़ा सामान)")}</h3>
                    {/* keyed so the home checkboxes reset when the puja changes */}
                    <ul key={puja} className="checklist-ul">
                        {data.home.map((item) => (
                            <li key={item}>
                                <label style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" }}>
                                    <input type="checkbox" /> <span>{tr(item)}</span>
                                </label>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
            <button
                type="button"
                className="book-btn shimmer"
                style={{ marginTop: "1.5rem" }}
                onClick={() => window.open(whatsappShareLink(buildChecklistShareMessage(puja, tr)), "_blank")}
            >
                <i className="fab fa-whatsapp"></i> {tr("घर के सामान की लिस्ट WhatsApp पर भेजें")}
            </button>
        </div>
    );
}
