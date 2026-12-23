"use client";
import { useEffect, useState } from "react";
import Link from "@/components/LocalLink";
import type { PanditListItem } from "@/lib/pandit-booking-data";
import { useLang } from "@/lib/lang";
import { PANDITS } from "./data";
import { useHomeContent } from "@/lib/site-config";
import { useLocalized } from "./localize";

export default function Pandits() {
    const { t, tr } = useLang();
    const L = useLocalized();
    const { pandits } = useHomeContent();
    const [live, setLive] = useState<PanditListItem[]>([]);

    // Real, bookable pandits replace the placeholder cards once any exist.
    useEffect(() => {
        const controller = new AbortController();
        fetch("/api/pandits", { signal: controller.signal })
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (data?.source === "supabase") setLive(data.pandits.slice(0, 6));
            })
            .catch((error) => {
                if (!controller.signal.aborted) console.error("home pandits load failed", error);
            });
        return () => controller.abort();
    }, []);

    const book = (href: string) => (
        <Link href={href} className="puja-book-btn pandit-book-btn">
            <i className="fas fa-calendar-check" aria-hidden="true"></i> {tr("Book Now")}
        </Link>
    );

    return (
        <section id="pandits" className="section">
            <div className="container">
                <div className="section-header">
                    <h2 className="section-title" id="pandits_title">{t("pandits_title", "प्रमाणित पंडित जी")}</h2>
                    <p className="section-subtitle" id="pandits_subtitle">{t("pandits_subtitle", "अनुभवी ब्राह्मण विद्वान")}</p>
                </div>
                <div className="pandits-grid">
                    {live.length > 0
                        ? live.map((p) => (
                              <div className="pandit-card" key={p.id}>
                                  <div className="pandit-avatar">
                                      {p.photoUrl ? (
                                          <img src={p.photoUrl} alt={tr(p.name)} loading="lazy" />
                                      ) : (
                                          <i className={p.avatar || "fas fa-om"} aria-hidden="true"></i>
                                      )}
                                  </div>
                                  <h3 className="p_name">{tr(p.name)}</h3>
                                  {p.rating && (
                                      <div className="rating">
                                          <i className="fas fa-star" aria-hidden="true"></i> <span>{p.rating}</span>
                                      </div>
                                  )}
                                  <p className="p_desc">{p.specialties.slice(0, 3).map((s) => tr(s)).join(", ")}</p>
                                  {book(`/pandit-booking?pandit=${encodeURIComponent(p.id)}`)}
                              </div>
                          ))
                        : pandits.map((p, i) => {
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
                            {book("/pandit-booking")}
                        </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
