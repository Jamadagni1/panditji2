"use client";

import { useEffect, useState } from "react";
import { useLang } from "@/lib/lang";
import { localeOf } from "@/lib/i18n/config";

export type LivePanditListing = {
    id: string;
    panditId: string;
    panditName: string;
    panditCity: string;
    panditRating: string;
    kind: "pandit_puja" | "online_puja";
    title: string;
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
            className="pp-live-section"
            aria-label={tr("Verified Pandit Listings (Live)")}
            style={{
                maxWidth: "var(--container)",
                margin: "2.5rem auto",
                padding: "0 1.25rem",
                width: "100%"
            }}
        >
            <div
                style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "flex-end",
                    gap: "0.75rem",
                    marginBottom: "1.2rem"
                }}
            >
                <div>
                    <span
                        style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "0.4rem",
                            padding: "0.28rem 0.75rem",
                            borderRadius: "var(--radius-pill)",
                            background: "var(--success-soft)",
                            border: "1px solid rgba(21, 128, 61, 0.32)",
                            color: "var(--success)",
                            fontSize: "0.74rem",
                            fontWeight: 700,
                            marginBottom: "0.45rem"
                        }}
                    >
                        <i className="fas fa-circle-check" aria-hidden="true"></i>
                        {tr("Approved & Live")}
                    </span>
                    <h2
                        style={{
                            fontFamily: "var(--font-serif)",
                            fontSize: "clamp(1.3rem, 2.8vw, 1.7rem)",
                            fontWeight: 700,
                            color: "var(--text)",
                            margin: 0
                        }}
                    >
                        {tr("Verified Pandit Listings (Live)")}
                    </h2>
                    <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", margin: "0.25rem 0 0" }}>
                        {kind === "online_puja"
                            ? tr("Direct temple sankalp & online puja services published by approved Pandits.")
                            : tr("Direct puja services published and priced by Superadmin-verified Pandits.")}
                    </p>
                </div>
                <span
                    style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.4rem",
                        padding: "0.38rem 0.85rem",
                        borderRadius: "var(--radius-pill)",
                        background: "var(--surface-2)",
                        border: "1px solid var(--border)",
                        color: "var(--maroon)",
                        fontSize: "0.82rem",
                        fontWeight: 700
                    }}
                >
                    <i className="fas fa-bolt" aria-hidden="true"></i>
                    {listings.length} {tr(listings.length === 1 ? "Live Service" : "Live Services")}
                </span>
            </div>

            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 300px), 1fr))",
                    gap: "1rem"
                }}
            >
                {listings.map((item) => (
                    <article
                        key={item.id}
                        style={{
                            background: "var(--surface)",
                            border: "1px solid var(--border)",
                            borderRadius: "var(--radius-lg)",
                            padding: "1.2rem",
                            display: "flex",
                            flexDirection: "column",
                            gap: "0.7rem",
                            minWidth: 0,
                            boxShadow: "var(--shadow-xs)"
                        }}
                    >
                        <div
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "flex-start",
                                gap: "0.5rem",
                                flexWrap: "wrap"
                            }}
                        >
                            <span
                                style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "0.32rem",
                                    padding: "0.24rem 0.65rem",
                                    borderRadius: "var(--radius-pill)",
                                    background: "var(--surface-2)",
                                    border: "1px solid var(--border-strong)",
                                    color: "var(--maroon)",
                                    fontSize: "0.73rem",
                                    fontWeight: 700
                                }}
                            >
                                <i
                                    className={item.kind === "online_puja" ? "fas fa-gopuram" : "fas fa-om"}
                                    aria-hidden="true"
                                ></i>
                                {item.kind === "online_puja" ? tr("Online Puja") : tr("Pandit Puja")}
                            </span>
                            {item.duration && (
                                <span style={{ fontSize: "0.78rem", color: "var(--muted)", display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                                    <i className="fas fa-clock" style={{ color: "var(--gold)" }} aria-hidden="true"></i>
                                    {item.duration}
                                </span>
                            )}
                        </div>

                        <div>
                            <h3 style={{ fontFamily: "var(--font-serif)", fontSize: "1.1rem", fontWeight: 700, color: "var(--text)", margin: 0 }}>
                                {item.title}
                            </h3>
                            <div
                                style={{
                                    display: "flex",
                                    flexWrap: "wrap",
                                    gap: "0.35rem 0.85rem",
                                    fontSize: "0.82rem",
                                    color: "var(--text-secondary)",
                                    marginTop: "0.35rem"
                                }}
                            >
                                <span>
                                    <i className="fas fa-user-check" style={{ color: "var(--success)", marginRight: "0.3rem" }} aria-hidden="true"></i>
                                    {item.panditName}
                                    {item.panditRating ? ` (${item.panditRating})` : ""}
                                </span>
                                {(item.city || item.panditCity || item.templeSlug) && (
                                    <span>
                                        <i className="fas fa-location-dot" style={{ color: "var(--gold)", marginRight: "0.3rem" }} aria-hidden="true"></i>
                                        {item.templeSlug ? item.templeSlug.replace(/-/g, " ") : item.city || item.panditCity}
                                    </span>
                                )}
                            </div>
                        </div>

                        {item.descr && (
                            <p style={{ fontSize: "0.86rem", color: "var(--text-secondary)", lineHeight: 1.5, margin: 0 }}>
                                {item.descr}
                            </p>
                        )}

                        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
                            {item.languages?.length > 0 && (
                                <span
                                    style={{
                                        fontSize: "0.73rem",
                                        padding: "0.22rem 0.58rem",
                                        borderRadius: "var(--radius-pill)",
                                        background: "var(--bg-subtle)",
                                        border: "1px solid var(--border)",
                                        color: "var(--text-secondary)"
                                    }}
                                >
                                    <i className="fas fa-language" style={{ color: "var(--gold)", marginRight: "0.28rem" }} aria-hidden="true"></i>
                                    {item.languages.join(", ")}
                                </span>
                            )}
                            {item.samagriIncluded && (
                                <span
                                    style={{
                                        fontSize: "0.73rem",
                                        padding: "0.22rem 0.58rem",
                                        borderRadius: "var(--radius-pill)",
                                        background: "var(--success-soft)",
                                        border: "1px solid rgba(21, 128, 61, 0.32)",
                                        color: "var(--success)"
                                    }}
                                >
                                    <i className="fas fa-box-open" style={{ marginRight: "0.28rem" }} aria-hidden="true"></i>
                                    {tr("Samagri Included")}
                                </span>
                            )}
                            {item.prasadAvailable && (
                                <span
                                    style={{
                                        fontSize: "0.73rem",
                                        padding: "0.22rem 0.58rem",
                                        borderRadius: "var(--radius-pill)",
                                        background: "var(--gold-soft)",
                                        border: "1px solid rgba(183, 121, 31, 0.35)",
                                        color: "var(--gold)"
                                    }}
                                >
                                    <i className="fas fa-gift" style={{ marginRight: "0.28rem" }} aria-hidden="true"></i>
                                    {tr("Prasad")}
                                    {item.prasadFeePaise > 0 ? ` (+${formatINR(item.prasadFeePaise, locale)})` : ` (${tr("Free")})`}
                                </span>
                            )}
                        </div>

                        {(item.includes?.length > 0 || item.excludes?.length > 0) && (
                            <div
                                style={{
                                    background: "var(--bg)",
                                    border: "1px solid var(--border)",
                                    borderRadius: "var(--radius-sm)",
                                    padding: "0.65rem 0.8rem",
                                    fontSize: "0.78rem",
                                    color: "var(--text-secondary)",
                                    display: "grid",
                                    gap: "0.35rem"
                                }}
                            >
                                {item.includes?.length > 0 && (
                                    <div>
                                        <strong style={{ color: "var(--success)" }}>{tr("Includes:")}</strong>{" "}
                                        {item.includes.slice(0, 3).join(" • ")}
                                        {item.includes.length > 3 ? ` (+${item.includes.length - 3})` : ""}
                                    </div>
                                )}
                                {item.excludes?.length > 0 && (
                                    <div>
                                        <strong style={{ color: "var(--danger)" }}>{tr("Excludes:")}</strong>{" "}
                                        {item.excludes.slice(0, 2).join(" • ")}
                                        {item.excludes.length > 2 ? ` (+${item.excludes.length - 2})` : ""}
                                    </div>
                                )}
                            </div>
                        )}

                        <div
                            style={{
                                marginTop: "auto",
                                paddingTop: "0.75rem",
                                borderTop: "1px solid var(--border)",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: "0.75rem",
                                flexWrap: "wrap"
                            }}
                        >
                            <div>
                                <small
                                    style={{
                                        display: "block",
                                        fontSize: "0.7rem",
                                        color: "var(--muted)",
                                        textTransform: "uppercase",
                                        letterSpacing: "0.04em"
                                    }}
                                >
                                    {tr("Price")}
                                </small>
                                <strong style={{ fontFamily: "var(--font-serif)", fontSize: "1.25rem", color: "var(--maroon)", fontWeight: 700 }}>
                                    {formatINR(item.pricePaise, locale)}
                                </strong>
                            </div>
                            <button
                                type="button"
                                onClick={() => onSelectListing?.(item)}
                                style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "0.42rem",
                                    padding: "0.62rem 1.05rem",
                                    borderRadius: "var(--radius-sm)",
                                    border: "none",
                                    background: "var(--primary)",
                                    color: "#FFFFFF",
                                    fontSize: "0.84rem",
                                    fontWeight: 700,
                                    cursor: "pointer"
                                }}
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
