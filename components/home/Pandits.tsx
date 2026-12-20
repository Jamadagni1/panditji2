"use client";
import { useLang } from "@/lib/lang";
import { PANDITS } from "./data";
import { useHomeContent } from "@/lib/site-config";
import { useLocalized } from "./localize";

export default function Pandits() {
    const { t } = useLang();
    const L = useLocalized();
    const { pandits } = useHomeContent();

    return (
        <section id="pandits" className="section">
            <div className="container">
                <div className="section-header">
                    <h2 className="section-title" id="pandits_title">{t("pandits_title", "प्रमाणित पंडित जी")}</h2>
                    <p className="section-subtitle" id="pandits_subtitle">{t("pandits_subtitle", "अनुभवी ब्राह्मण विद्वान")}</p>
                </div>
                <div className="pandits-grid">
                    {pandits.map((p, i) => {
                        const builtIn = PANDITS[i]?.name === p.name && PANDITS[i]?.desc === p.desc; // edited rows are shown as typed
                        const ratingValue = p.rating ? parseFloat(p.rating) : NaN;
                        return (
                        <div className="pandit-card" key={`${i}-${p.name}`}>
                            <div className="pandit-avatar"><i className={p.avatar || "fas fa-om"} aria-hidden="true"></i></div>
                            <h3 className="p_name">{builtIn ? L("p_names", i, p.name) : p.name}</h3>
                            {p.rating && !Number.isNaN(ratingValue) && (
                                <div className="rating" aria-label={`${p.rating} / 5`}>
                                    {[0, 1, 2, 3, 4].map((s) => {
                                        const iconClass =
                                            ratingValue >= s + 0.75
                                                ? "fas fa-star"
                                                : ratingValue >= s + 0.25
                                                  ? "fas fa-star-half-alt"
                                                  : "far fa-star";
                                        return <i key={s} className={iconClass} aria-hidden="true"></i>;
                                    })}
                                    <span>{p.rating}</span>
                                </div>
                            )}
                            <p className="p_desc">{builtIn ? L("p_descs", i, p.desc) : p.desc}</p>
                        </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
