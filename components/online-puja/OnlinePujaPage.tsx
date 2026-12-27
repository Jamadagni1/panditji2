"use client";
import { useEffect, useMemo, useState } from "react";
import { loginHref, readReturnSelection } from "@/lib/booking-return";
import Link from "@/components/LocalLink";
import Reveal from "@/components/Reveal";
import SubNavbar from "@/components/SubNavbar";
import { useLang } from "@/lib/lang";
import { localeOf } from "@/lib/i18n/config";
import { useSiteConfig } from "@/lib/site-config";
import {
    FALLBACK_ONLINE_PUJAS,
    FALLBACK_TEMPLES,
    type OnlinePujaPackage,
    type TempleItem
} from "@/lib/online-puja-data";
import TempleCard from "./TempleCard";
import OnlinePujaForm from "./OnlinePujaForm";
import ApprovedPanditListings, { type LivePanditListing } from "@/components/pandit-portal/ApprovedPanditListings";

function formatINR(paise: number, locale: string) {
    return new Intl.NumberFormat(locale, {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0
    }).format(Math.round(paise / 100));
}

export default function OnlinePujaPage() {
    const { lang, tr } = useLang();
    const { whatsapp } = useSiteConfig();
    const locale = localeOf(lang);

    // Full catalog used for city filter options, temple cards, and booking form dropdowns.
    const [allTemples, setAllTemples] = useState<TempleItem[]>(FALLBACK_TEMPLES);
    const [allPackages, setAllPackages] = useState<OnlinePujaPackage[]>(FALLBACK_ONLINE_PUJAS);
    // Filtered packages returned by GET /api/online-pujas?temple=...&city=...
    const [packages, setPackages] = useState<OnlinePujaPackage[]>(FALLBACK_ONLINE_PUJAS);
    const [source, setSource] = useState<"supabase" | "fallback">("fallback");
    const [loading, setLoading] = useState(false);

    const [cityFilter, setCityFilter] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [activeTempleFilter, setActiveTempleFilter] = useState("");

    // Form selection state (stays synced with clicked TempleCard & "Book Online Puja" button).
    const [formTempleSlug, setFormTempleSlug] = useState(FALLBACK_TEMPLES[0]?.slug ?? "");
    const [formPackageId, setFormPackageId] = useState(FALLBACK_ONLINE_PUJAS[0]?.id ?? "");
    const [selectedListing, setSelectedListing] = useState<LivePanditListing | null>(null);

    // Load full catalog once on mount.
    useEffect(() => {
        let cancelled = false;
        fetch("/api/online-pujas")
            .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
            .then((data) => {
                if (cancelled) return;
                if (Array.isArray(data?.temples) && data.temples.length > 0) {
                    setAllTemples(data.temples);
                    setFormTempleSlug((prev) =>
                        data.temples.some((t: TempleItem) => t.slug === prev) ? prev : data.temples[0].slug
                    );
                }
                if (Array.isArray(data?.packages) && data.packages.length > 0) {
                    setAllPackages(data.packages);
                    setPackages(data.packages);
                    setFormPackageId((prev) =>
                        data.packages.some((p: OnlinePujaPackage) => p.id === prev) ? prev : data.packages[0].id
                    );
                }
                if (data?.source === "supabase" || data?.source === "fallback") {
                    setSource(data.source);
                }
            })
            .catch(() => {
                // Keep FALLBACK_* data seamlessly if API is unreachable.
            });
        return () => {
            cancelled = true;
        };
    }, []);

    // Query API when city or temple filter changes.
    useEffect(() => {
        if (!cityFilter && !activeTempleFilter) {
            setPackages(allPackages);
            return;
        }

        let cancelled = false;
        const params = new URLSearchParams();
        if (activeTempleFilter) params.set("temple", activeTempleFilter);
        if (cityFilter) params.set("city", cityFilter);

        setLoading(true);
        fetch(`/api/online-pujas?${params.toString()}`)
            .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
            .then((data) => {
                if (cancelled) return;
                if (Array.isArray(data?.packages)) setPackages(data.packages);
                if (data?.source === "supabase" || data?.source === "fallback") setSource(data.source);
            })
            .catch(() => {
                if (cancelled) return;
                const matchedTemples = allTemples.filter((t) => {
                    const matchCity = !cityFilter || t.city.toLowerCase() === cityFilter.toLowerCase();
                    const matchTemple = !activeTempleFilter || t.slug === activeTempleFilter;
                    return matchCity && matchTemple;
                });
                const allowedSlugs = new Set(matchedTemples.map((t) => t.slug));
                setPackages(allPackages.filter((p) => allowedSlugs.has(p.templeSlug)));
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [cityFilter, activeTempleFilter, allTemples, allPackages]);

    const cities = useMemo(() => {
        return Array.from(new Set(allTemples.map((t) => t.city))).sort((a, b) => a.localeCompare(b));
    }, [allTemples]);

    const templeBySlug = useMemo(() => {
        const map = new Map<string, TempleItem>();
        for (const t of allTemples) map.set(t.slug, t);
        return map;
    }, [allTemples]);

    const packageCountByTemple = useMemo(() => {
        const counts = new Map<string, number>();
        for (const p of allPackages) {
            counts.set(p.templeSlug, (counts.get(p.templeSlug) ?? 0) + 1);
        }
        return counts;
    }, [allPackages]);

    // Client-side search across temple name/city/deity and package name/tag/desc.
    const visibleTemples = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        const base = cityFilter
            ? allTemples.filter((t) => t.city.toLowerCase() === cityFilter.toLowerCase())
            : allTemples;
        if (!q) return base;
        return base.filter((t) =>
            `${t.name} ${t.city} ${t.state} ${t.deity} ${t.desc}`.toLowerCase().includes(q)
        );
    }, [searchQuery, cityFilter, allTemples]);

    const visiblePackages = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return packages.filter((pkg) => {
            if (!q) return true;
            const temple = templeBySlug.get(pkg.templeSlug);
            const hay = `${pkg.name} ${pkg.tag} ${pkg.desc} ${temple?.name ?? ""} ${temple?.city ?? ""}`.toLowerCase();
            return hay.includes(q);
        });
    }, [packages, searchQuery, templeBySlug]);

    // Restores the temple and package chosen before a login round trip (see loginHref).
    useEffect(() => {
        const saved = readReturnSelection(["temple", "package"]);
        if (saved.temple) setFormTempleSlug(saved.temple);
        if (saved.package) setFormPackageId(saved.package);
    }, []);

    const handleSelectTempleCard = (slug: string) => {
        const nextSlug = activeTempleFilter === slug ? "" : slug;
        setActiveTempleFilter(nextSlug);
        setFormTempleSlug(slug);
        const firstPkg = allPackages.find((p) => p.templeSlug === slug);
        if (firstPkg) setFormPackageId(firstPkg.id);
        if (nextSlug) {
            document.getElementById("puja-packages")?.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    };

    const handleBookPackage = (pkg: OnlinePujaPackage) => {
        setSelectedListing(null);
        setFormTempleSlug(pkg.templeSlug);
        setFormPackageId(pkg.id);
        document.getElementById("online-puja-booking")?.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    const handleSelectLiveListing = (listing: LivePanditListing) => {
        setSelectedListing(listing);
        if (listing.templeSlug && allTemples.some((t) => t.slug === listing.templeSlug)) {
            setFormTempleSlug(listing.templeSlug);
            const firstPkg = allPackages.find((p) => p.templeSlug === listing.templeSlug);
            if (firstPkg) setFormPackageId(firstPkg.id);
        }
        document.getElementById("online-puja-booking")?.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    const handleResetFilters = () => {
        setCityFilter("");
        setSearchQuery("");
        setActiveTempleFilter("");
    };

    const hasFilters = Boolean(cityFilter || searchQuery.trim() || activeTempleFilter);

    return (
        <div className="online-puja-page">
            <Reveal />
            <SubNavbar>
                <li>
                    <Link className="nav-link" href="/pandit-booking">
                        <i className="fas fa-praying-hands"></i> {tr("Pandit Booking")}
                    </Link>
                </li>
                <li>
                    <Link className="nav-link" href="/samagri">
                        <i className="fas fa-box-open"></i> {tr("Samagri")}
                    </Link>
                </li>
                <li>
                    <Link className="nav-link" href="/">
                        <i className="fas fa-arrow-left"></i> {tr("होम वापस जाएं")}
                    </Link>
                </li>
            </SubNavbar>

            <section className="section op-hero">
                <div className="container">
                    <div className="section-header op-hero-head">
                        <span className="op-eyebrow">
                            <i className="fas fa-gopuram" aria-hidden="true"></i>
                            {tr("Sacred Temple Sankalp Sevas")}
                        </span>
                        <h1 className="section-title">
                            {tr("Online Puja")} <span className="op-title-accent">&amp; {tr("Temple Puja")}</span>
                        </h1>
                        <p className="section-subtitle">
                            {tr("Participate in authentic Vedic rituals performed in your name and gotra at revered temples across India, with WhatsApp video updates and optional Prasad delivery.")}
                        </p>
                        <div className="op-trust-row">
                            <span className="op-trust-pill">
                                <i className="fas fa-user-check" aria-hidden="true"></i> {tr("Verified Temple Pandits")}
                            </span>
                            <span className="op-trust-pill">
                                <i className="fab fa-whatsapp" aria-hidden="true"></i> {tr("Sankalp Video Confirmation")}
                            </span>
                            <span className="op-trust-pill">
                                <i className="fas fa-gift" aria-hidden="true"></i> {tr("Optional Prasad Delivery")}
                            </span>
                        </div>
                    </div>

                    {/* Filter Bar */}
                    <div className="op-filters" role="search" aria-label={tr("Filter temples and pujas")}>
                        <div className="op-filter-field">
                            <i className="fas fa-location-dot" aria-hidden="true"></i>
                            <select
                                aria-label={tr("Filter by city")}
                                value={cityFilter}
                                onChange={(e) => {
                                    setCityFilter(e.target.value);
                                    setActiveTempleFilter("");
                                }}
                            >
                                <option value="">{tr("All Cities")}</option>
                                {cities.map((city) => (
                                    <option key={city} value={city}>
                                        {city}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="op-filter-field">
                            <i className="fas fa-magnifying-glass" aria-hidden="true"></i>
                            <input
                                type="search"
                                aria-label={tr("Search temples or pujas")}
                                placeholder={tr("Search temple, deity, city or puja...")}
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>

                        <button
                            type="button"
                            className="op-reset-btn"
                            onClick={handleResetFilters}
                            disabled={!hasFilters}
                        >
                            <i className="fas fa-rotate-left" aria-hidden="true"></i>
                            <span>{tr("Reset")}</span>
                        </button>
                    </div>

                    {/* Temples Grid */}
                    <div className="op-subhead">
                        <h2>
                            <i className="fas fa-gopuram" aria-hidden="true"></i>
                            {tr("Popular Temples")}
                        </h2>
                        <div className="op-subhead-actions">
                            <span className="op-count">
                                {visibleTemples.length} {tr(visibleTemples.length === 1 ? "temple" : "temples")}
                            </span>
                            <span className="op-source-note">
                                <i className="fas fa-database" aria-hidden="true"></i>
                                {source === "supabase" ? tr("Live catalog") : tr("Featured temples")}
                            </span>
                        </div>
                    </div>

                    {visibleTemples.length === 0 ? (
                        <div className="op-empty">
                            <i className="fas fa-gopuram" aria-hidden="true"></i>
                            <p>{tr("No temples matched your current filter.")}</p>
                        </div>
                    ) : (
                        <div className="op-temples-grid">
                            {visibleTemples.map((temple) => (
                                <TempleCard
                                    key={temple.slug}
                                    temple={temple}
                                    packageCount={packageCountByTemple.get(temple.slug) ?? 0}
                                    isActive={activeTempleFilter === temple.slug}
                                    onSelect={handleSelectTempleCard}
                                />
                            ))}
                        </div>
                    )}

                    {/* Packages Grid */}
                    <div id="puja-packages" className="op-subhead op-packages-anchor">
                        <h2>
                            <i className="fas fa-fire" aria-hidden="true"></i>
                            {activeTempleFilter
                                ? `${templeBySlug.get(activeTempleFilter)?.name ?? ""} — ${tr("Puja Packages")}`
                                : tr("Online Puja Packages")}
                        </h2>
                        <div className="op-subhead-actions">
                            {activeTempleFilter && (
                                <button
                                    type="button"
                                    className="op-reset-btn op-reset-btn-sm"
                                    onClick={() => setActiveTempleFilter("")}
                                >
                                    {tr("Show all temples")}
                                </button>
                            )}
                            <span className="op-count">
                                {loading ? tr("Updating...") : `${visiblePackages.length} ${tr(visiblePackages.length === 1 ? "package" : "packages")}`}
                            </span>
                        </div>
                    </div>

                    {visiblePackages.length === 0 ? (
                        <div className="op-empty">
                            <i className="fas fa-om" aria-hidden="true"></i>
                            <p>{tr("No online puja packages matched your filter.")}</p>
                        </div>
                    ) : (
                        <div className="op-packages-grid">
                            {visiblePackages.map((pkg) => {
                                const temple = templeBySlug.get(pkg.templeSlug);
                                const isSelected = formPackageId === pkg.id;
                                return (
                                    <article
                                        key={pkg.id}
                                        className={`op-pkg-card${isSelected ? " is-selected" : ""}`}
                                    >
                                        <div className="op-pkg-top">
                                            <span className="puja-tag">{pkg.tag}</span>
                                            <span className="op-pkg-duration">
                                                <i className="fas fa-clock" aria-hidden="true"></i>
                                                {pkg.duration}
                                            </span>
                                        </div>

                                        <h3>{pkg.name}</h3>

                                        {temple && (
                                            <div className="op-pkg-temple">
                                                <i className="fas fa-gopuram" aria-hidden="true"></i>
                                                <span>
                                                    {temple.name}, {temple.city}
                                                </span>
                                            </div>
                                        )}

                                        <p className="op-pkg-desc">{pkg.desc}</p>

                                        <div className="op-pkg-meta">
                                            {pkg.prasadAvailable && (
                                                <span className="op-meta-chip is-prasad">
                                                    <i className="fas fa-gift" aria-hidden="true"></i>
                                                    {tr("Prasad option")} (+{formatINR(pkg.prasadFeePaise, locale)})
                                                </span>
                                            )}
                                            <span className="op-meta-chip">
                                                <i className="fas fa-video" aria-hidden="true"></i>
                                                {tr("WhatsApp clip")}
                                            </span>
                                        </div>

                                        <div className="op-pkg-footer">
                                            <div className="op-pkg-price">
                                                <small>{tr("Starting at")}</small>
                                                <strong>{formatINR(pkg.pricePaise, locale)}</strong>
                                            </div>
                                            <button
                                                type="button"
                                                className="op-book-action"
                                                onClick={() => handleBookPackage(pkg)}
                                            >
                                                <i className="fas fa-hands-praying" aria-hidden="true"></i>
                                                <span>{tr("Book Online Puja")}</span>
                                            </button>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </div>
            </section>

            {/* Live Approved Pandit Listings */}
            <ApprovedPanditListings
                kind="online_puja"
                city={cityFilter}
                temple={activeTempleFilter}
                onSelectListing={handleSelectLiveListing}
            />

            {/* Booking Form */}
            <OnlinePujaForm
                temples={allTemples}
                packages={allPackages}
                selectedTempleSlug={formTempleSlug}
                selectedPackageId={formPackageId}
                selectedListing={selectedListing}
                onClearListing={() => setSelectedListing(null)}
                onTempleChange={(slug) => setFormTempleSlug(slug)}
                onPackageChange={(id) => {
                    setSelectedListing(null);
                    setFormPackageId(id);
                }}
            />

            {/* Quick help note */}
            <section className="section op-help">
                <div className="container op-help-inner">
                    <p className="op-help-text">
                        {tr("Need a custom temple sankalp or help choosing a puja?")}{" "}
                        <a
                            href={`https://wa.me/${whatsapp}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="op-help-link"
                        >
                            {tr("Chat with us on WhatsApp")}
                        </a>
                    </p>
                </div>
            </section>
        </div>
    );
}
