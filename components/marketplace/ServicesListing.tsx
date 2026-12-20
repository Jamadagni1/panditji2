"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "@/components/LocalLink";
import SubNavbar from "@/components/SubNavbar";
import { useCart } from "@/lib/cart";
import { useLang } from "@/lib/lang";
import {
    ALL_CATEGORIES,
    FALLBACK_SERVICES,
    type ServiceItem,
    type ServiceType
} from "@/lib/marketplace-data";

const formatRupees = (paise: number) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: paise % 100 === 0 ? 0 : 2
    }).format(paise / 100);

const categoryMetaMap = new Map(ALL_CATEGORIES.map((c) => [c.slug, c]));

const CATEGORY_ICON_FALLBACK: Record<string, string> = {
    pandit: "fas fa-hands-praying",
    online_puja: "fas fa-laptop-house",
    temple_puja: "fas fa-gopuram",
    astrology: "fas fa-star-and-crescent",
    kundli: "fas fa-scroll",
    samagri: "fas fa-mortar-pestle",
    events: "fas fa-calendar-days",
    pilgrimage: "fas fa-route",
    courses: "fas fa-book-open",
    yoga: "fas fa-spa"
};

const cartKindForCategory = (category: string): "service" | "product" | "event" | "pilgrimage" => {
    if (category === "samagri") return "product";
    if (category === "events") return "event";
    if (category === "pilgrimage") return "pilgrimage";
    return "service";
};

const serviceTypeLabel = (type: ServiceType, isHi: boolean) => {
    if (type === "online") return isHi ? "ऑनलाइन" : "Online";
    if (type === "offline") return isHi ? "ऑफ़लाइन / घर पर" : "Offline / In-Person";
    return isHi ? "ऑनलाइन व ऑफ़लाइन" : "Online & Offline";
};

const PRICE_RANGES = [
    { value: "", labelEn: "Any Price", labelHi: "कोई भी शुल्क" },
    { value: "0-2000", labelEn: "Under ₹2,000", labelHi: "₹2,000 से कम" },
    { value: "2000-5000", labelEn: "₹2,000 – ₹5,000", labelHi: "₹2,000 – ₹5,000" },
    { value: "5000-15000", labelEn: "₹5,000 – ₹15,000", labelHi: "₹5,000 – ₹15,000" },
    { value: "15000+", labelEn: "₹15,000+", labelHi: "₹15,000+" }
];

const RATING_OPTIONS = [
    { value: "0", labelEn: "Any Rating", labelHi: "कोई भी रेटिंग" },
    { value: "4", labelEn: "4.0+ Stars", labelHi: "4.0+ स्टार" },
    { value: "4.5", labelEn: "4.5+ Stars", labelHi: "4.5+ स्टार" },
    { value: "4.8", labelEn: "4.8+ Stars", labelHi: "4.8+ स्टार" }
];

function matchesPriceRange(pricePaise: number, range: string): boolean {
    if (!range) return true;
    const rupees = pricePaise / 100;
    if (range === "0-2000") return rupees < 2000;
    if (range === "2000-5000") return rupees >= 2000 && rupees <= 5000;
    if (range === "5000-15000") return rupees >= 5000 && rupees <= 15000;
    if (range === "15000+") return rupees >= 15000;
    return true;
}

export default function ServicesListing() {
    const searchParams = useSearchParams();
    const { lang } = useLang();
    const { addItem, itemCount } = useCart();
    const isHi = lang === "hi";

    const [category, setCategory] = useState(searchParams.get("category") ?? "");
    const [city, setCity] = useState(searchParams.get("city") ?? "");
    const [language, setLanguage] = useState(searchParams.get("lang") ?? "");
    const [serviceType, setServiceType] = useState(searchParams.get("type") ?? "");
    const [priceRange, setPriceRange] = useState("");
    const [minRating, setMinRating] = useState("0");
    const [query, setQuery] = useState(searchParams.get("q") ?? "");

    const [services, setServices] = useState<ServiceItem[]>(FALLBACK_SERVICES);
    const [source, setSource] = useState<"supabase" | "fallback">("fallback");
    const [loading, setLoading] = useState(false);
    const [addedId, setAddedId] = useState<string | null>(null);

    // Collect filter dropdown choices from the full fallback catalog + currently fetched items
    const filterOptions = useMemo(() => {
        const citiesSet = new Set<string>();
        const langsSet = new Set<string>();
        for (const item of [...FALLBACK_SERVICES, ...services]) {
            item.cities.forEach((c) => {
                if (c && c.trim()) citiesSet.add(c.trim());
            });
            item.languages.forEach((l) => {
                if (l && l.trim()) langsSet.add(l.trim());
            });
        }
        return {
            cities: Array.from(citiesSet).sort((a, b) => a.localeCompare(b)),
            languages: Array.from(langsSet).sort((a, b) => a.localeCompare(b))
        };
    }, [services]);

    const fetchServices = useCallback(
        async (signal?: AbortSignal) => {
            const params = new URLSearchParams();
            if (category) params.set("category", category);
            if (city) params.set("city", city);
            if (language) params.set("lang", language);
            if (serviceType) params.set("type", serviceType);
            if (query.trim()) params.set("q", query.trim());

            setLoading(true);
            try {
                const res = await fetch(`/api/services?${params.toString()}`, {
                    signal,
                    cache: "no-store"
                });
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const data = (await res.json()) as {
                    services?: ServiceItem[];
                    source?: "supabase" | "fallback";
                };
                if (Array.isArray(data.services)) {
                    setServices(data.services);
                    setSource(data.source === "supabase" ? "supabase" : "fallback");
                    return;
                }
                throw new Error("Invalid payload");
            } catch (err) {
                if ((err as Error)?.name === "AbortError") return;
                // Seamless local fallback if API is unreachable
                const q = query.trim().toLowerCase();
                const filtered = FALLBACK_SERVICES.filter((item) => {
                    if (category && item.category !== category) return false;
                    if (city && !item.cities.some((c) => c.toLowerCase() === city.toLowerCase())) return false;
                    if (language && !item.languages.some((l) => l.toLowerCase() === language.toLowerCase())) return false;
                    if (serviceType && item.serviceType !== serviceType && item.serviceType !== "both") return false;
                    if (q) {
                        const haystack = `${item.name} ${item.tag} ${item.desc} ${item.providerName}`.toLowerCase();
                        if (!haystack.includes(q)) return false;
                    }
                    return true;
                });
                setServices(filtered);
                setSource("fallback");
            } finally {
                setLoading(false);
            }
        },
        [category, city, language, serviceType, query]
    );

    useEffect(() => {
        const controller = new AbortController();
        const timer = window.setTimeout(() => {
            void fetchServices(controller.signal);
        }, 180);
        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [fetchServices]);

    const visibleServices = useMemo(() => {
        const ratingFloor = Number(minRating) || 0;
        return services.filter((item) => {
            if (!matchesPriceRange(item.pricePaise, priceRange)) return false;
            if (ratingFloor > 0 && item.rating < ratingFloor) return false;
            return true;
        });
    }, [services, priceRange, minRating]);

    const handleReset = () => {
        setCategory("");
        setCity("");
        setLanguage("");
        setServiceType("");
        setPriceRange("");
        setMinRating("0");
        setQuery("");
    };

    const handleAddToCart = (svc: ServiceItem) => {
        addItem({
            id: svc.id,
            kind: cartKindForCategory(svc.category),
            name: svc.name,
            subtitle: `${svc.tag} · ${svc.duration}`,
            pricePaise: svc.pricePaise,
            qty: 1,
            href: `/services/${svc.slug}`
        });
        setAddedId(svc.id);
        window.setTimeout(() => {
            setAddedId((prev) => (prev === svc.id ? null : prev));
        }, 2000);
    };

    const hasFilters = Boolean(category || city || language || serviceType || priceRange || minRating !== "0" || query.trim());

    return (
        <main className="mp-page">
            <SubNavbar>
                <li><Link className="nav-link" href="/categories">{isHi ? "श्रेणियाँ" : "Categories"}</Link></li>
                <li><Link className="nav-link" href="/pandit-booking">{isHi ? "पंडित बुकिंग" : "Pandit Booking"}</Link></li>
                <li>
                    <Link className="nav-link" href="/cart">
                        <i className="fas fa-shopping-bag" aria-hidden="true" />{" "}
                        {isHi ? "कार्ट" : "Cart"}
                        {itemCount > 0 ? ` (${itemCount})` : ""}
                    </Link>
                </li>
                <li><Link className="nav-link" href="/">{isHi ? "होम" : "Home"}</Link></li>
            </SubNavbar>

            <div className="mp-container">
                <nav className="mp-breadcrumbs" aria-label="Breadcrumb">
                    <Link href="/">{isHi ? "होम" : "Home"}</Link>
                    <span aria-hidden="true">/</span>
                    <span className="mp-crumb-current">{isHi ? "सभी सेवाएं" : "Services"}</span>
                </nav>

                <header className="mp-hero">
                    <span className="mp-eyebrow">
                        <i className="fas fa-list-check" aria-hidden="true" />
                        {isHi ? "पारदर्शी सेवा सूची" : "Verified Service Catalog"}
                    </span>
                    <h1 className="mp-title">
                        {isHi ? "धार्मिक एवं आध्यात्मिक सेवाएं खोजें" : "Browse & Filter All Services"}
                    </h1>
                    <p className="mp-subtitle">
                        {isHi
                            ? "शहर, भाषा, शुल्क, सेवा प्रकार (ऑनलाइन/ऑफ़लाइन) और रेटिंग के अनुसार अपनी आवश्यकता के अनुरूप सही सेवा चुनें।"
                            : "Compare starting prices, durations, languages, availability, and verified providers before adding to cart or booking directly."}
                    </p>
                </header>

                {/* Quick Category Chips */}
                <div className="mp-chips" style={{ justifyContent: "center", marginBottom: "1.25rem" }}>
                    <button
                        type="button"
                        onClick={() => setCategory("")}
                        className={`mp-chip mp-chip-btn ${category === "" ? "mp-chip-active" : ""}`}
                    >
                        {isHi ? "सभी" : "All"}
                    </button>
                    {ALL_CATEGORIES.map((cat) => (
                        <button
                            key={cat.slug}
                            type="button"
                            onClick={() => setCategory(cat.slug)}
                            className={`mp-chip mp-chip-btn ${category === cat.slug ? "mp-chip-active" : ""}`}
                        >
                            <i className={cat.icon} aria-hidden="true" />
                            {cat.name}
                        </button>
                    ))}
                </div>

                {/* Filter Bar */}
                <section className="mp-filters" aria-label={isHi ? "सेवा फ़िल्टर" : "Service filters"}>
                    <div className="mp-filter-row">
                        <label className="mp-field">
                            <span className="mp-label">{isHi ? "खोजें" : "Search"}</span>
                            <input
                                type="search"
                                className="mp-input"
                                placeholder={isHi ? "पूजा, ज्योतिष, योग..." : "Griha Pravesh, Rudrabhishek..."}
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                            />
                        </label>

                        <label className="mp-field">
                            <span className="mp-label">{isHi ? "शहर" : "City"}</span>
                            <select className="mp-select" value={city} onChange={(e) => setCity(e.target.value)}>
                                <option value="">{isHi ? "सभी शहर" : "All Cities"}</option>
                                {filterOptions.cities.map((c) => (
                                    <option key={c} value={c}>{c}</option>
                                ))}
                            </select>
                        </label>

                        <label className="mp-field">
                            <span className="mp-label">{isHi ? "भाषा" : "Language"}</span>
                            <select className="mp-select" value={language} onChange={(e) => setLanguage(e.target.value)}>
                                <option value="">{isHi ? "सभी भाषाएं" : "All Languages"}</option>
                                {filterOptions.languages.map((l) => (
                                    <option key={l} value={l}>{l}</option>
                                ))}
                            </select>
                        </label>

                        <label className="mp-field">
                            <span className="mp-label">{isHi ? "सेवा प्रकार" : "Service Type"}</span>
                            <select
                                className="mp-select"
                                value={serviceType}
                                onChange={(e) => setServiceType(e.target.value)}
                            >
                                <option value="">{isHi ? "सभी प्रकार" : "All Types"}</option>
                                <option value="offline">{isHi ? "ऑफ़लाइन / घर पर" : "Offline / In-Person"}</option>
                                <option value="online">{isHi ? "ऑनलाइन" : "Online"}</option>
                                <option value="both">{isHi ? "ऑनलाइन व ऑफ़लाइन" : "Both Available"}</option>
                            </select>
                        </label>

                        <label className="mp-field">
                            <span className="mp-label">{isHi ? "शुल्क सीमा" : "Price Range"}</span>
                            <select
                                className="mp-select"
                                value={priceRange}
                                onChange={(e) => setPriceRange(e.target.value)}
                            >
                                {PRICE_RANGES.map((opt) => (
                                    <option key={opt.value || "any"} value={opt.value}>
                                        {isHi ? opt.labelHi : opt.labelEn}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label className="mp-field">
                            <span className="mp-label">{isHi ? "न्यूनतम रेटिंग" : "Rating"}</span>
                            <select
                                className="mp-select"
                                value={minRating}
                                onChange={(e) => setMinRating(e.target.value)}
                            >
                                {RATING_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {isHi ? opt.labelHi : opt.labelEn}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label className="mp-field">
                            <span className="mp-label">{isHi ? "श्रेणी" : "Category"}</span>
                            <select
                                className="mp-select"
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                            >
                                <option value="">{isHi ? "सभी श्रेणियाँ" : "All Categories"}</option>
                                {ALL_CATEGORIES.map((cat) => (
                                    <option key={cat.slug} value={cat.slug}>{cat.name}</option>
                                ))}
                            </select>
                        </label>

                        <div className="mp-filter-actions">
                            <button
                                type="button"
                                onClick={handleReset}
                                disabled={!hasFilters}
                                className="mp-btn-ghost mp-btn-block"
                            >
                                <i className="fas fa-rotate-left" aria-hidden="true" />
                                {isHi ? "रीसेट" : "Reset Filters"}
                            </button>
                        </div>
                    </div>
                </section>

                {/* Results Bar */}
                <div className="mp-results-bar">
                    <span>
                        {loading
                            ? isHi
                                ? "सेवाएं लोड हो रही हैं..."
                                : "Updating services..."
                            : isHi
                              ? `${visibleServices.length} सेवाएं मिलीं`
                              : `Showing ${visibleServices.length} ${visibleServices.length === 1 ? "service" : "services"}`}
                    </span>
                    <span className="mp-badge mp-badge-muted">
                        <i className="fas fa-database" aria-hidden="true" />
                        {source === "supabase" ? "Live catalog" : "Curated catalog"}
                    </span>
                </div>

                {/* Listing Grid */}
                {visibleServices.length === 0 ? (
                    <div className="mp-empty">
                        <i className="fas fa-search" aria-hidden="true" />
                        <h2 className="mp-card-title">
                            {isHi ? "इस फ़िल्टर के लिए कोई सेवा नहीं मिली" : "No Matching Services Found"}
                        </h2>
                        <p className="mp-card-desc">
                            {isHi
                                ? "कृपया फ़िल्टर बदलें या सभी सेवाएं देखने के लिए रीसेट करें।"
                                : "Try clearing one or more filters to browse the full catalog."}
                        </p>
                        <button type="button" onClick={handleReset} className="mp-btn">
                            {isHi ? "सभी फ़िल्टर हटाएं" : "Reset Filters"}
                        </button>
                    </div>
                ) : (
                    <section className="mp-grid">
                        {visibleServices.map((svc) => {
                            const catMeta = categoryMetaMap.get(svc.category);
                            const iconClass = catMeta?.icon ?? CATEGORY_ICON_FALLBACK[svc.category] ?? "fas fa-om";
                            const isAdded = addedId === svc.id;

                            return (
                                <article key={svc.id} className="mp-card mp-card-interactive">
                                    <div className="mp-card-media">
                                        <i className={iconClass} aria-hidden="true" />
                                        <span
                                            className="mp-badge mp-badge-gold"
                                            style={{ position: "absolute", top: "0.7rem", left: "0.7rem" }}
                                        >
                                            {svc.tag || catMeta?.name || svc.category}
                                        </span>
                                        <span
                                            className="mp-badge mp-badge-success"
                                            style={{ position: "absolute", top: "0.7rem", right: "0.7rem" }}
                                        >
                                            <i className="fas fa-star" aria-hidden="true" />
                                            {svc.rating.toFixed(1)}
                                        </span>
                                    </div>

                                    <div className="mp-card-head">
                                        <h2 className="mp-card-title">{svc.name}</h2>
                                        <div style={{ textAlign: "right", flexShrink: 0 }}>
                                            <span className="mp-price">{formatRupees(svc.pricePaise)}</span>
                                            <span className="mp-price-unit">{isHi ? "शुरुआती शुल्क" : "starting"}</span>
                                        </div>
                                    </div>

                                    <p className="mp-card-desc">{svc.desc}</p>

                                    <div className="mp-card-meta">
                                        <span>
                                            <i className="fas fa-clock" aria-hidden="true" />
                                            {svc.duration}
                                        </span>
                                        <span>
                                            <i className="fas fa-globe" aria-hidden="true" />
                                            {serviceTypeLabel(svc.serviceType, isHi)}
                                        </span>
                                        <span>
                                            <i className="fas fa-user-check" aria-hidden="true" />
                                            {svc.providerName}
                                        </span>
                                    </div>

                                    <div className="mp-chips">
                                        {svc.cities.slice(0, 3).map((c) => (
                                            <span key={c} className="mp-chip">
                                                <i className="fas fa-location-dot" aria-hidden="true" />
                                                {c}
                                            </span>
                                        ))}
                                        {svc.cities.length > 3 && (
                                            <span className="mp-chip">+{svc.cities.length - 3} more</span>
                                        )}
                                    </div>

                                    <div className="mp-card-footer">
                                        <div className="mp-inline-actions" style={{ width: "100%" }}>
                                            <Link href={`/services/${svc.slug}`} className="mp-btn-ghost mp-btn-sm">
                                                {isHi ? "विवरण देखें" : "View Details"}
                                            </Link>
                                            <button
                                                type="button"
                                                onClick={() => handleAddToCart(svc)}
                                                className="mp-btn-ghost mp-btn-sm"
                                            >
                                                <i className={isAdded ? "fas fa-check" : "fas fa-cart-plus"} aria-hidden="true" />
                                                {isAdded ? (isHi ? "जोड़ा गया" : "Added") : isHi ? "कार्ट में" : "Add to Cart"}
                                            </button>
                                            <Link href={svc.bookingHref} className="mp-btn mp-btn-sm" style={{ marginLeft: "auto" }}>
                                                {isHi ? "बुक करें" : "Book Now"}
                                            </Link>
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </section>
                )}
            </div>
        </main>
    );
}
