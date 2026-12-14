"use client";
import { ChangeEvent, useState } from "react";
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
    const [values, setValues] = useState<BudgetValues>(DEFAULT_BUDGET);

    const setField =
        (key: keyof BudgetValues) =>
        (e: ChangeEvent<HTMLSelectElement>) =>
            setValues((prev) => ({ ...prev, [key]: e.target.value }));

    const total = calculateBudgetTotal(values);

    return (
        <div className={`tool-panel${active ? " active" : ""}`}>
            <h2 className="tool-heading">2. पारदर्शी पूजा बजट कैलकुलेटर (Zero Hidden Cost)</h2>
            <div className="tool-form-grid">
                <div>
                    <label htmlFor="budgetPuja">पूजा का प्रकार</label>
                    <select id="budgetPuja" className="tool-input" value={values.puja} onChange={setField("puja")}>
                        {CALC_PUJA_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                    </select>
                </div>
                <div>
                    <label htmlFor="budgetPandits">पंडित जी की संख्या</label>
                    <select id="budgetPandits" className="tool-input" value={values.pandits} onChange={setField("pandits")}>
                        {CALC_PANDIT_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                    </select>
                </div>
                <div>
                    <label htmlFor="budgetSamagri">पूजा सामग्री किट चाहिए?</label>
                    <select id="budgetSamagri" className="tool-input" value={values.samagri} onChange={setField("samagri")}>
                        {CALC_SAMAGRI_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                    </select>
                </div>
            </div>
            <div className="budget-result-box">
                <p>अनुमानित कुल राशि (Fixed Price):</p>
                <div className="budget-total">{formatRupees(total)}</div>
                <small style={{ color: "#a8e6cf" }}>
                    <i className="fas fa-shield-alt"></i> इसके अलावा ₹1 भी अतिरिक्त या छिपा हुआ शुल्क नहीं।
                </small>
                <div style={{ marginTop: "1rem" }}>
                    <button
                        type="button"
                        className="book-btn shimmer"
                        onClick={() => window.open(whatsappBookingLink(buildBudgetBookingMessage(values)), "_blank")}
                    >
                        <i className="fab fa-whatsapp"></i> इसी बजट में बुकिंग कन्फर्म करें
                    </button>
                </div>
            </div>
        </div>
    );
}
