"use client";
import { useLang } from "@/lib/lang";
import { SANSKAARS } from "./data";
import { useHomeContent } from "@/lib/site-config";
import { useLocalized } from "./localize";

export default function Sanskaars() {
    const { t } = useLang();
    const L = useLocalized();
    const { sanskaars } = useHomeContent();

    return (
        <section id="services" className="section">
            <div className="container">
                <div className="section-header">
                    <h2 className="section-title" id="services_title">{t("services_title", "षोडश (16) संस्कार")}</h2>
                    <p className="section-subtitle" id="services_subtitle">{t("services_subtitle", "गर्भाधान से अंत्येष्टि तक, हम आपके हर धार्मिक अनुष्ठान के लिए अनुभवी पंडित उपलब्ध कराते हैं।")}</p>
                </div>
                <div className="services-grid sanskaar-grid">
                    {sanskaars.map((s, i) => {
                        const builtIn = SANSKAARS[i]?.name === s.name && SANSKAARS[i]?.desc === s.desc; // edited rows are shown as typed
                        return (
                        <div className="service-card sanskaar-card" key={`${i}-${s.name}`}>
                            <h3 className="s_name">{builtIn ? L("s_names", i, s.name) : s.name}</h3>
                            <p className="s_desc">{builtIn ? L("s_descs", i, s.desc) : s.desc}</p>
                        </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
