"use client";

import { useEffect, useState } from "react";
import { useLang } from "@/lib/lang";
import { localeOf } from "@/lib/i18n/config";
import "./approved-pandit-listings.css";

export type LivePanditListing = {
    id: string;
    panditId: string;
    panditName: string;
    panditCity: string;
    panditRating: string;
    kind: "pandit_puja" | "online_puja";
    title: string;
    category: string;
    descr: string;
    city: string;
    templeSlug: string;
    duration: string;
    pricePaise: number;
    languages: string[];
    samagriIncluded: boolean;
    prasadAvailable: boolean;
    prasadFeePaise: number;
    includes: string[];
    excludes: string[];
    cancellationPolicy: string;
};

type Props = {
    kind: "pandit_puja" | "online_puja";
    city?: string;
    temple?: string;
    onSelectListing?: (listing: LivePanditListing) => void;
};

function formatINR(paise: number, locale: string) {
    return new Intl.NumberFormat(locale, {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0
    }).format(Math.round((paise || 0) / 100));
}

export default function ApprovedPanditListings({ kind, city, temple, onSelectListing }: Props) {
    const { lang, tr } = useLang();
    const locale = localeOf(lang);
    const [listings, setListings] = useState<LivePanditListing[]>([]);
    const [loaded, setLoaded] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        const params = new URLSearchParams({ kind });
        if (city && city.trim()) params.set("city", city.trim());
        if (temple && temple.trim()) params.set("temple", temple.trim());

        fetch(`/api/pandit/live-listings?${params.toString()}`, { signal: controller.signal })
            .then(async (res) => {
                if (!res.ok) return { listings: [] };
                return (await res.json()) as { listings?: LivePanditListing[] };
            })
            .then((data) => {
                if (controller.signal.aborted) return;
                setListings(Array.isArray(data?.listings) ? data.listings : []);
                setLoaded(true);
            })
            .catch(() => {
                if (controller.signal.aborted) return;
                setListings([]);
                setLoaded(true);
            });

        return () => controller.abort();
    }, [kind, city, temple]);

    if (!loaded || listings.length === 0) return null;

    return (
        <section
            aria-label={tr("Verified Pandit Listings (Live)")}
            className="pp-live-section apl-section"
        >
            <div
                className="apl-header"
            >
                <div>
                    <span
                        className="apl-pill"
                    >
                        <i className="fas fa-circle-check" aria-hidden="true"></i>
                        {tr("Approved & Live")}
                    </span>
                    <h2
                        className="apl-title"
                    >
                        {tr("Verified Pandit Listings (Live)")}
                    </h2>
                    <p className="apl-subtitle">
                        {kind === "online_puja"
                            ? tr("Direct temple sankalp & online puja services published by approved Pandits.")
                            : tr("Direct puja services published and priced by Superadmin-verified Pandits.")}
                    </p>
                </div>
                <span
                    className="apl-count"
                >
                    <i className="fas fa-bolt" aria-hidden="true"></i>
                    {listings.length} {tr(listings.length === 1 ? "Live Service" : "Live Services")}
                </span>
            </div>

            <div
                className="apl-grid"
            >
                {listings.map((item) => (
                    <article
                        key={item.id}
                        className="apl-card"
                    >
                        <div
                            className="apl-card-top"
                        >
                            <span
                                className="apl-kind-badge"
                            >
                                <i
                                    className={item.kind === "online_puja" ? "fas fa-gopuram" : "fas fa-om"}
                                    aria-hidden="true"
                                ></i>
                                {item.kind === "online_puja" ? tr("Online Puja") : tr("Pandit Puja")}
                            </span>
                            {item.duration && (
                                <span className="apl-duration">
                                    <i className="fas fa-clock apl-icon-gold" aria-hidden="true"></i>
                                    {item.duration}
                                </span>
                            )}
                        </div>

                        <div>
                            <h3 className="apl-card-title">
                                {item.title}
                            </h3>
                            <div
                                className="apl-card-meta"
                            >
                                <span>
                                    <i className="fas fa-user-check apl-icon apl-icon-success" aria-hidden="true"></i>
                                    {item.panditName}
                                    {item.panditRating ? ` (${item.panditRating})` : ""}
                                </span>
                                {(item.city || item.panditCity || item.templeSlug) && (
                                    <span>
                                        <i className="fas fa-location-dot apl-icon apl-icon-gold" aria-hidden="true"></i>
                                        {item.templeSlug ? item.templeSlug.replace(/-/g, " ") : item.city || item.panditCity}
                                    </span>
                                )}
                            </div>
                        </div>

                        {item.descr && (
                            <p className="apl-card-desc">
                                {item.descr}
                            </p>
                        )}

                        <div className="apl-tags">
                            {item.languages?.length > 0 && (
                                <span
                                    className="apl-tag"
                                >
                                    <i className="fas fa-language apl-icon apl-icon-gold" aria-hidden="true"></i>
                                    {item.languages.join(", ")}
                                </span>
                            )}
                            {item.samagriIncluded && (
                                <span
                                    className="apl-tag apl-tag--success"
                                >
                                    <i className="fas fa-box-open apl-icon" aria-hidden="true"></i>
                                    {tr("Samagri Included")}
                                </span>
                            )}
                            {item.prasadAvailable && (
                                <span
                                    className="apl-tag apl-tag--gold"
                                >
                                    <i className="fas fa-gift apl-icon" aria-hidden="true"></i>
                                    {tr("Prasad")}
                                    {item.prasadFeePaise > 0 ? ` (+${formatINR(item.prasadFeePaise, locale)})` : ` (${tr("Free")})`}
                                </span>
                            )}
                        </div>

                        {(item.includes?.length > 0 || item.excludes?.length > 0) && (
                            <div
                                className="apl-notes"
                            >
                                {item.includes?.length > 0 && (
                                    <div>
                                        <strong className="apl-text-success">{tr("Includes:")}</strong>{" "}
                                        {item.includes.slice(0, 3).join(" • ")}
                                        {item.includes.length > 3 ? ` (+${item.includes.length - 3})` : ""}
                                    </div>
                                )}
                                {item.excludes?.length > 0 && (
                                    <div>
                                        <strong className="apl-text-danger">{tr("Excludes:")}</strong>{" "}
                                        {item.excludes.slice(0, 2).join(" • ")}
                                        {item.excludes.length > 2 ? ` (+${item.excludes.length - 2})` : ""}
                                    </div>
                                )}
                            </div>
                        )}

                        <div
                            className="apl-footer"
                        >
                            <div>
                                <small
                                    className="apl-price-label"
                                >
                                    {tr("Price")}
                                </small>
                                <strong className="apl-price">
                                    {formatINR(item.pricePaise, locale)}
                                </strong>
                            </div>
                            <button
                                type="button"
                                onClick={() => onSelectListing?.(item)}
                                className="apl-book-btn"
                            >
                                <i className="fas fa-calendar-check" aria-hidden="true"></i>
                                {tr("Book This Service")}
                            </button>
                        </div>
                    </article>
                ))}
            </div>
        </section>
    );
}
