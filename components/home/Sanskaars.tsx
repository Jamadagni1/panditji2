"use client";
import { useLang } from "@/lib/lang";
import { SANSKAARS } from "./data";
import { useLocalized } from "./localize";

export default function Sanskaars() {
    const { t } = useLang();
    const L = useLocalized();

    return (
        <section id="services" className="section">
            <div className="container">
                <div className="section-header">
                    <h2 className="section-title" id="services_title">{t("services_title", "षोडश (16) संस्कार")}</h2>
                    <p className="section-subtitle" id="services_subtitle">{t("services_subtitle", "गर्भाधान से अंत्येष्टि तक, हम आपके हर धार्मिक अनुष्ठान के लिए अनुभवी पंडित उपलब्ध कराते हैं।")}</p>
                </div>
                <div className="services-grid sanskaar-grid">
                    {SANSKAARS.map((s, i) => (
                        <div className="service-card sanskaar-card" key={s.name}>
                            <h3 className="s_name">{L("s_names", i, s.name)}</h3>
                            <p className="s_desc">{L("s_descs", i, s.desc)}</p>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
