"use client";
import { useLang } from "@/lib/lang";
import { PANDITS } from "./data";
import { useLocalized } from "./localize";

export default function Pandits() {
    const { t } = useLang();
    const L = useLocalized();

    return (
        <section id="pandits" className="section">
            <div className="container">
                <div className="section-header">
                    <h2 className="section-title" id="pandits_title">{t("pandits_title", "प्रमाणित पंडित जी")}</h2>
                    <p className="section-subtitle" id="pandits_subtitle">{t("pandits_subtitle", "अनुभवी ब्राह्मण विद्वान")}</p>
                </div>
                <div className="pandits-grid">
                    {PANDITS.map((p, i) => (
                        <div className="pandit-card" key={p.name}>
                            <div className="pandit-avatar"><i className={p.avatar}></i></div>
                            <h3 className="p_name">{L("p_names", i, p.name)}</h3>
                            <div className="rating">
                                {[0, 1, 2, 3, 4].map((s) => (
                                    <i key={s} className="fas fa-star"></i>
                                ))}
                                <span>{p.rating}</span>
                            </div>
                            <p className="p_desc">{L("p_descs", i, p.desc)}</p>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
