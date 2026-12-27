"use client";
import { useEffect, useState } from "react";
import { useLang } from "@/lib/lang";
import {
    CHECKLIST_DATA,
    CHECKLIST_PUJA_OPTIONS,
    ChecklistPujaKey,
    buildChecklistShareMessage,
    whatsappShareLink
} from "@/lib/tools-data";

const storageKey = (puja: ChecklistPujaKey) => `checklist-home:${puja}`;

export default function ChecklistPanel({ active }: { active: boolean }) {
    const { tr } = useLang();
    const [puja, setPuja] = useState<ChecklistPujaKey>("grihapravesh");
    const [checked, setChecked] = useState<string[]>([]);
    const data = CHECKLIST_DATA[puja];

    // Ticks are kept per puja on this device, so they survive a refresh.
    useEffect(() => {
        try {
            const raw = window.localStorage.getItem(storageKey(puja));
            const parsed: unknown = raw ? JSON.parse(raw) : [];
            setChecked(Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : []);
        } catch (error) {
            console.error("checklist load failed", error);
            setChecked([]);
        }
    }, [puja]);

    const toggle = (item: string) => {
        const next = checked.includes(item) ? checked.filter((x) => x !== item) : [...checked, item];
        setChecked(next);
        try {
            window.localStorage.setItem(storageKey(puja), JSON.stringify(next));
        } catch (error) {
            console.error("checklist save failed", error);
        }
    };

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
                                <i className="fas fa-check-circle tool-icon-success"></i> {tr(item)}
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
                                <label className="tool-check-label">
                                    <input type="checkbox" checked={checked.includes(item)} onChange={() => toggle(item)} /> <span>{tr(item)}</span>
                                </label>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
            <button
                type="button"
                className="book-btn tool-mt-lg"
                onClick={() => window.open(whatsappShareLink(buildChecklistShareMessage(puja, tr)), "_blank")}
            >
                <i className="fab fa-whatsapp"></i> {tr("घर के सामान की लिस्ट WhatsApp पर भेजें")}
            </button>
        </div>
    );
}
