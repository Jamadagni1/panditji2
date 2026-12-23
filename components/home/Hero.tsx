"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Reveal from "@/components/Reveal";
import HeroBg from "@/components/home/HeroBg";
import { useLang } from "@/lib/lang";
import { sectionLinkProps } from "@/lib/utils";
import { localeOf } from "@/lib/i18n/config";
import { useSiteConfig } from "@/lib/site-config";

export default function Hero() {
    const { lang, t, tr } = useLang();
    const { stat1, stat2, phone_tel } = useSiteConfig();
    const STAT_TARGETS = [stat1, stat2];
    const numberFormat = new Intl.NumberFormat(localeOf(lang));
    /** Localizes the leading digits of a counter label, keeping any "K" suffix. */
    const formatCount = (value: string) => value.replace(/^\d+/, (digits) => numberFormat.format(Number(digits)));
    const [counts, setCounts] = useState<string[]>([stat1, stat2]);
    const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

    useEffect(() => () => timers.current.forEach(clearTimeout), []);

    /** Port of script.js animateCounters(): counts up to each data-target, then restores the label. */
    const animateCounters = useCallback(() => {
        timers.current.forEach(clearTimeout);
        timers.current = [];

        STAT_TARGETS.forEach((rawTarget, i) => {
            const isK = /k$/i.test(rawTarget);
            const numericPart = parseFloat(rawTarget.replace(/k$/i, ""));
            if (Number.isNaN(numericPart)) return;

            const target = numericPart * (isK ? 1000 : 1);
            const step = Math.max(1, target / 50);
            let count = 0;

            const update = () => {
                if (count < target) {
                    count = Math.min(target, count + step);
                    const text = Math.ceil(count).toLocaleString() + (isK ? "K" : "");
                    setCounts((prev) => prev.map((v, j) => (j === i ? text : v)));
                    timers.current.push(setTimeout(update, 30));
                } else {
                    setCounts((prev) => prev.map((v, j) => (j === i ? rawTarget : v)));
                }
            };
            update();
        });
    }, [stat1, stat2]); // eslint-disable-line react-hooks/exhaustive-deps

    return (
        <>
            <Reveal onHero={animateCounters} />
            <section id="hero" className="hero">
                <HeroBg />
                <div className="hero-container">
                    <div className="hero-content">
                        <span className="hero-eyebrow">
                            <i className="fas fa-om" aria-hidden="true"></i> {tr("वैदिक परंपरा • प्रमाणित ब्राह्मण")}
                        </span>
                        <h1 id="hero_h1" dangerouslySetInnerHTML={{ __html: t("hero_h1", "शुद्ध <span>वैदिक</span> पूजा<br>अनुष्ठान सेवा") }} />
                        <p id="hero_p" dangerouslySetInnerHTML={{ __html: t("hero_p", "प्रमाणित ब्राह्मणों द्वारा घर पर या लाइव पूजा।<br> | 1 घंटे में आपके स्थान पर") }} />

                        <div className="stats-grid">
                            <div className="stat-card">
                                <span className="stat-number" data-target={stat1}>{formatCount(counts[0])}</span>
                                <span className="stat-label" id="stat_pooja">{t("stat_pooja", "सफल पूजा")}</span>
                            </div>
                            <div className="stat-card">
                                <span className="stat-number" data-target={stat2}>{formatCount(counts[1])}</span>
                                <span className="stat-label" id="stat_pandits">{t("stat_pandits", "पंडित जी")}</span>
                            </div>
                        </div>

                        <div className="cta-buttons">
                            <a className="hero-cta cta-primary" {...sectionLinkProps("booking")} id="btn_book">
                                <i className="fas fa-calendar-check" aria-hidden="true"></i> {t("btn_book", "अभी बुक करें")}
                            </a>
                            <a href={`tel:${phone_tel}`} className="hero-cta cta-secondary" id="btn_call">
                                <i className="fas fa-phone"></i> {t("btn_call", "कॉल करें")}
                            </a>
                        </div>
                    </div>
                </div>
            </section>
        </>
    );
}
