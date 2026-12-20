"use client";
import { ChangeEvent, useState } from "react";
import { useLang } from "@/lib/lang";
import { localeOf } from "@/lib/i18n/config";
import {
    BudgetValues,
    CALC_PANDIT_OPTIONS,
    CALC_PUJA_OPTIONS,
    CALC_SAMAGRI_OPTIONS,
    DEFAULT_BUDGET,
    buildBudgetBookingMessage,
    calculateBudgetTotal,
    formatRupees,
    whatsappBookingLink
} from "@/lib/tools-data";

export default function BudgetPanel({ active }: { active: boolean }) {
    const { lang, tr } = useLang();
    const [values, setValues] = useState<BudgetValues>(DEFAULT_BUDGET);

    const setField =
        (key: keyof BudgetValues) =>
        (e: ChangeEvent<HTMLSelectElement>) =>
            setValues((prev) => ({ ...prev, [key]: e.target.value }));

    const total = calculateBudgetTotal(values);

    return (
        <div className={`tool-panel${active ? " active" : ""}`}>
            <h2 className="tool-heading">{tr("2. पारदर्शी पूजा बजट कैलकुलेटर (Zero Hidden Cost)")}</h2>
            <div className="tool-form-grid">
                <div>
                    <label htmlFor="budgetPuja">{tr("पूजा का प्रकार")}</label>
                    <select id="budgetPuja" className="tool-input" value={values.puja} onChange={setField("puja")}>
                        {CALC_PUJA_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>{tr(o.label)}</option>
                        ))}
                    </select>
                </div>
                <div>
                    <label htmlFor="budgetPandits">{tr("पंडित जी की संख्या")}</label>
                    <select id="budgetPandits" className="tool-input" value={values.pandits} onChange={setField("pandits")}>
                        {CALC_PANDIT_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>{tr(o.label)}</option>
                        ))}
                    </select>
                </div>
                <div>
                    <label htmlFor="budgetSamagri">{tr("पूजा सामग्री किट चाहिए?")}</label>
                    <select id="budgetSamagri" className="tool-input" value={values.samagri} onChange={setField("samagri")}>
                        {CALC_SAMAGRI_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>{tr(o.label)}</option>
                        ))}
                    </select>
                </div>
            </div>
            <div className="budget-result-box">
                <p>{tr("अनुमानित कुल राशि (Fixed Price):")}</p>
                <div className="budget-total">{formatRupees(total, localeOf(lang))}</div>
                <small style={{ color: "var(--success)", fontWeight: 600 }}>
                    <i className="fas fa-shield-alt"></i> {tr("इसके अलावा ₹1 भी अतिरिक्त या छिपा हुआ शुल्क नहीं।")}
                </small>
                <div style={{ marginTop: "1rem" }}>
                    <button
                        type="button"
                        className="book-btn"
                        onClick={() => window.open(whatsappBookingLink(buildBudgetBookingMessage(values, tr, lang)), "_blank")}
                    >
                        <i className="fab fa-whatsapp"></i> {tr("इसी बजट में बुकिंग कन्फर्म करें")}
                    </button>
                </div>
            </div>
        </div>
    );
}
