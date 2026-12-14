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