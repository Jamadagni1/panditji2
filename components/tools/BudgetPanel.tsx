"use client";
import { ChangeEvent, useEffect, useState } from "react";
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

type Option = { value: string; label: string };
type CatalogItem = { name: string; category: string; pricePaise: number };

const rupees = (paise: number) => Math.round(paise / 100);

export default function BudgetPanel({ active }: { active: boolean }) {
    const { lang, tr } = useLang();
    const [values, setValues] = useState<BudgetValues>(DEFAULT_BUDGET);
    const [pujaOptions, setPujaOptions] = useState<Option[]>(CALC_PUJA_OPTIONS);
    const [samagriOptions, setSamagriOptions] = useState<Option[]>(CALC_SAMAGRI_OPTIONS);

    // Puja and samagri prices come from the same catalog as the shop; the hardcoded lists are the fallback.
    useEffect(() => {
        let cancelled = false;
        fetch("/api/services")
            .then((r) => r.json())
            .then((data: { services?: CatalogItem[] }) => {
                if (cancelled) return;
                const services = Array.isArray(data.services) ? data.services : [];
                const pujas = services
                    .filter((s) => s.category === "pandit" && s.pricePaise > 0)
                    .map((s) => ({ value: String(rupees(s.pricePaise)), label: `${s.name} (₹ ${rupees(s.pricePaise).toLocaleString("en-IN")})` }));
                const kit = services.find((s) => s.category === "samagri" && s.pricePaise > 0);
                if (pujas.length > 0) {
                    setPujaOptions(pujas);
                    setValues((prev) => (pujas.some((o) => o.value === prev.puja) ? prev : { ...prev, puja: pujas[0].value }));
                }
                if (kit) {
                    setSamagriOptions([
                        { value: String(rupees(kit.pricePaise)), label: `हाँ, संपूर्ण शुद्ध किट (+₹ ${rupees(kit.pricePaise).toLocaleString("en-IN")})` },
                        { value: "0", label: "नहीं, सामग्री हम खुद लाएंगे (₹ 0)" }
                    ]);
                    const kitValue = String(rupees(kit.pricePaise));
                    setValues((prev) => (prev.samagri === "0" ? prev : { ...prev, samagri: kitValue }));
                }
            })
            .catch((error) => console.error("budget prices load failed", error));
        return () => {
            cancelled = true;
        };
    }, []);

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
                        {pujaOptions.map((o) => (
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
                        {samagriOptions.map((o) => (
                            <option key={o.value} value={o.value}>{tr(o.label)}</option>
                        ))}
                    </select>
                </div>
            </div>
            <div className="budget-result-box">
                <p>{tr("अनुमानित कुल राशि (Fixed Price):")}</p>
                <div className="budget-total">{formatRupees(total, localeOf(lang))}</div>
                <small className="tool-small-success">
                    <i className="fas fa-shield-alt"></i> {tr("इसके अलावा ₹1 भी अतिरिक्त या छिपा हुआ शुल्क नहीं।")}
                </small>
                <div className="tool-mt">
                    <button
                        type="button"
                        className="book-btn"
                        onClick={() => window.open(whatsappBookingLink(buildBudgetBookingMessage(values, tr, lang, pujaOptions)), "_blank")}
                    >
                        <i className="fab fa-whatsapp"></i> {tr("इसी बजट में बुकिंग कन्फर्म करें")}
                    </button>
                </div>
            </div>
        </div>
    );
}
