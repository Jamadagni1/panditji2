"use client";
import { Fragment, useEffect, useRef, useState } from "react";
import Link from "@/components/LocalLink";
import Reveal from "@/components/Reveal";
import SubNavbar from "@/components/SubNavbar";
import { useLang } from "@/lib/lang";
import {
    FALLBACK_PANDITS,
    PANDIT_CITIES,
    PREFERRED_LANGUAGES,
    type PanditListItem
} from "@/lib/pandit-booking-data";
import PanditCard from "./PanditCard";
import PanditBookingForm from "./PanditBookingForm";
import ApprovedPanditListings, { type LivePanditListing } from "@/components/pandit-portal/ApprovedPanditListings";

const BOOKING_STATUS_STEPS = [
    "Booking Requested",
    "Payment Confirmed",
    "Provider Assigned",
    "Accepted",
    "Service Scheduled",
    "Service Completed"
];

export default function PanditBookingPage() {
    const { tr } = useLang();

    const [filterCity, setFilterCity] = useState("");
    const [filterLang, setFilterLang] = useState("");
    const [pandits, setPandits] = useState<PanditListItem[]>(FALLBACK_PANDITS);
    const [source, setSource] = useState<"supabase" | "fallback">("fallback");
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState(false);

    const [selectedPandit, setSelectedPandit] = useState<PanditListItem | null>(null);
    const [selectedListing, setSelectedListing] = useState<LivePanditListing | null>(null);
    const [formCity, setFormCity] = useState(PANDIT_CITIES[0] ?? "");
    const [formLang, setFormLang] = useState(PREFERRED_LANGUAGES[0] ?? "");
    const [activeStep, setActiveStep] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        const params = new URLSearchParams();
        if (filterCity) params.set("city", filterCity);
        if (filterLang) params.set("lang", filterLang);
        const query = params.toString();

        setLoading(true);
        setFetchError(false);

        fetch(`/api/pandits${query ? `?${query}` : ""}`, { signal: controller.signal })
            .then(async (res) => {
                if (!res.ok) throw new Error(`pandits ${res.status}`);
                return (await res.json()) as {
                    pandits: PanditListItem[];
                    source: "supabase" | "fallback";
                };
            })
            .then((data) => {
                if (controller.signal.aborted) return;
                setPandits(Array.isArray(data.pandits) ? data.pandits : []);
                setSource(data.source === "supabase" ? "supabase" : "fallback");
            })
            .catch((err) => {
                if (controller.signal.aborted) return;
                console.error(err);
                setFetchError(true);
                // Client-side fallback filter so the page stays usable offline.
                const filtered = FALLBACK_PANDITS.filter((p) => {
                    const matchCity = !filterCity || p.city.toLowerCase() === filterCity.toLowerCase();
                    const matchLang =
                        !filterLang ||
                        p.languages.some((l) => l.toLowerCase() === filterLang.toLowerCase());
                    return matchCity && matchLang;
                });
                setPandits(filtered);
                setSource("fallback");
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });

        return () => controller.abort();
    }, [filterCity, filterLang]);

    const scrollToElement = (id: string) => {
        const el = document.getElementById(id);
        if (!el) return;
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    };

    const handleSelectPandit = (pandit: PanditListItem) => {
        setSelectedPandit(pandit);
        if (pandit.city && PANDIT_CITIES.includes(pandit.city)) {
            setFormCity(pandit.city);
        }
        if (pandit.languages.length > 0 && PREFERRED_LANGUAGES.includes(pandit.languages[0])) {
            setFormLang(filterLang && pandit.languages.includes(filterLang) ? filterLang : pandit.languages[0]);
        }
        scrollToElement("pandit-booking-form");
    };

    // Restores the city chosen before a login round trip (see loginHref). The pandit is restored below.
    useEffect(() => {
        const city = new URLSearchParams(window.location.search).get("city");
        if (city && (PANDIT_CITIES as readonly string[]).includes(city)) setFormCity(city);
    }, []);

    // "Book Now" on a home page card links here with ?pandit=<id>.
    const preselected = useRef(false);
    useEffect(() => {
        if (loading || preselected.current) return;
        preselected.current = true;
        const id = new URLSearchParams(window.location.search).get("pandit");
        const match = id ? pandits.find((p) => p.id === id) : undefined;
        if (match) handleSelectPandit(match);
    }, [loading, pandits]);

    const handleSelectLiveListing = (listing: LivePanditListing) => {
        setSelectedListing(listing);
        const existing = pandits.find((p) => p.id === listing.panditId);
        const panditObj: PanditListItem = existing ?? {
            id: listing.panditId,
            name: listing.panditName,
            city: listing.city || listing.panditCity,
            languages: listing.languages ?? [],
            specialties: [listing.title],
            experienceYears: null,
            photoUrl: null,
            avatar: "fas fa-user-check",
            rating: listing.panditRating || "Verified",
            bio: listing.descr || ""
        };
        handleSelectPandit(panditObj);
    };

    const handleResetFilters = () => {
        setFilterCity("");
        setFilterLang("");
    };

    const handleFilterCityChange = (next: string) => {
        setFilterCity(next);
        if (next && PANDIT_CITIES.includes(next)) {
            setFormCity(next);
        }
    };

    const handleFilterLangChange = (next: string) => {
        setFilterLang(next);
        if (next && PREFERRED_LANGUAGES.includes(next)) {
            setFormLang(next);
        }
    };

    return (
        <div className="pandit-booking-page">
            <Reveal />
            <SubNavbar>
                <li>
                    <Link className="nav-link" href="/online-puja">
                        <i className="fas fa-gopuram" aria-hidden="true"></i> {tr("ऑनलाइन व मंदिर पूजा")}
                    </Link>
                </li>
                <li>
                    <Link className="nav-link" href="/samagri">
                        <i className="fas fa-box-open" aria-hidden="true"></i> {tr("पूजा सामग्री")}
                    </Link>
                </li>
                <li>
                    <Link className="nav-link" href="/">
                        <i className="fas fa-arrow-left" aria-hidden="true"></i> {tr("होम वापस जाएं")}
                    </Link>
                </li>
            </SubNavbar>

            <div className="pb-container">
                {/* Hero Header */}
                <header className="pb-hero">
                    <span className="pb-eyebrow">
                        <i className="fas fa-shield-halved" aria-hidden="true"></i>{" "}
                        {tr("Verified Vedic Scholars")}
                    </span>
                    <h1 className="pb-title">{tr("Pandit Booking")}</h1>
                    <p className="pb-subtitle">
                        {tr("Book experienced, background-verified Pandits for Griha Pravesh, Satyanarayan Katha, Rudrabhishek, Sanskaars, and Vastu rituals in your city and preferred language.")}
                    </p>
                    <div className="pb-hero-actions">
                        <button
                            type="button"
                            className="book-btn pb-hero-book"
                            onClick={() => scrollToElement("pandit-booking-form")}
                        >
                            <i className="fas fa-calendar-check" aria-hidden="true"></i> {tr("Book Now")}
                        </button>
                        <button
                            type="button"
                            className="pb-btn-ghost"
                            onClick={() => scrollToElement("pandit-directory")}
                        >
                            <i className="fas fa-users" aria-hidden="true"></i> {tr("Browse Pandits")}
                        </button>
                        <Link href="/pandit-register" className="pb-btn-ghost">
                            <i className="fas fa-user-plus" aria-hidden="true"></i> {tr("Register as a Pandit")}
                        </Link>
                    </div>
                </header>

                {/* Booking Status Stepper Legend */}
                <section className="pb-stepper-card" aria-label={tr("Booking Statuses")}>
                    <div className="pb-stepper-label">
                        <i className="fas fa-route" aria-hidden="true"></i> {tr("How Your Booking Progresses")}
                    </div>
                    <ol className="pb-stepper">
                        {BOOKING_STATUS_STEPS.map((step, index) => (
                            <Fragment key={step}>
                                <li className={`pb-step${index <= activeStep ? " is-active" : ""}`}>
                                    <span className="pb-step-num">{index + 1}</span>
                                    <span className="pb-step-text">{tr(step)}</span>
                                </li>
                                {index < BOOKING_STATUS_STEPS.length - 1 && (
                                    <li className="pb-step-arrow" aria-hidden="true">
                                        <i className="fas fa-chevron-right"></i>
                                    </li>
                                )}
                            </Fragment>
                        ))}
                    </ol>
                </section>

                {/* Filter Bar & Pandit Directory */}
                <section id="pandit-directory" className="pb-section">
                    <div className="pb-section-head">
                        <div>
                            <h2>{tr("Available Pandits")}</h2>
                            <p>
                                {tr("Filter by city and language, or request auto-assignment of the best available Pandit.")}
                            </p>
                        </div>
                        <span className="pb-count-pill">
                            <i className="fas fa-user-check" aria-hidden="true"></i>{" "}
                            {loading
                                ? tr("Loading...")
                                : tr("{count} Pandits", { count: pandits.length })}
                            {!loading && source === "fallback" && !fetchError && (
                                <span className="pb-featured-note">· {tr("Featured")}</span>
                            )}
                        </span>
                    </div>

                    {/* Filter Bar */}
                    <div className="pb-filter-bar" role="region" aria-label={tr("Filter Pandits")}>
                        <div className="pb-filter-field">
                            <label htmlFor="pb-filter-city">
                                <i className="fas fa-city" aria-hidden="true"></i> {tr("City")}
                            </label>
                            <select
                                id="pb-filter-city"
                                value={filterCity}
                                onChange={(e) => handleFilterCityChange(e.target.value)}
                            >
                                <option value="">{tr("All Cities")}</option>
                                {PANDIT_CITIES.map((city) => (
                                    <option key={city} value={city}>
                                        {tr(city)}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="pb-filter-field">
                            <label htmlFor="pb-filter-lang">
                                <i className="fas fa-language" aria-hidden="true"></i> {tr("Language")}
                            </label>
                            <select
                                id="pb-filter-lang"
                                value={filterLang}
                                onChange={(e) => handleFilterLangChange(e.target.value)}
                            >
                                <option value="">{tr("All Languages")}</option>
                                {PREFERRED_LANGUAGES.map((language) => (
                                    <option key={language} value={language}>
                                        {tr(language)}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="pb-filter-actions">
                            <button
                                type="button"
                                className="pb-reset-btn"
                                onClick={handleResetFilters}
                                disabled={!filterCity && !filterLang}
                            >
                                <i className="fas fa-rotate-left" aria-hidden="true"></i> {tr("Reset")}
                            </button>
                        </div>
                    </div>

                    {/* Auto-assign verified Pandit Option */}
                    <div className={`pb-autoassign-bar${selectedPandit === null ? " is-selected" : ""}`}>
                        <div className="pb-autoassign-copy">
                            <i className="fas fa-wand-magic-sparkles" aria-hidden="true"></i>
                            <div>
                                <strong>{tr("Auto-assign verified Pandit (Booking Request)")}</strong>
                                <span>
                                    {tr("Not sure whom to choose? Submit a booking request and we will assign a verified Pandit matching your city, ritual, and language.")}
                                </span>
                            </div>
                        </div>
                        <button
                            type="button"
                            className="pb-btn-ghost"
                            onClick={() => {
                                setSelectedPandit(null);
                                scrollToElement("pandit-booking-form");
                            }}
                        >
                            {selectedPandit === null ? tr("Proceed to Request") : tr("Use Auto-assign")}
                        </button>
                    </div>

                    {fetchError && (
                        <p className="pb-field-hint pb-fetch-hint">
                            <i className="fas fa-circle-info" aria-hidden="true"></i>{" "}
                            {tr("Showing featured Pandits while live directory is unavailable.")}
                        </p>
                    )}

                    {/* Pandit Grid */}
                    {pandits.length > 0 ? (
                        <div className="pb-pandit-grid">
                            {pandits.map((pandit) => (
                                <PanditCard
                                    key={pandit.id}
                                    pandit={pandit}
                                    selected={selectedPandit?.id === pandit.id}
                                    onSelect={handleSelectPandit}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="pb-empty-state">
                            <i className="fas fa-search" aria-hidden="true"></i>
                            <p>
                                {tr("No Pandits match the selected filters right now. You can reset filters or submit an auto-assign booking request below.")}
                            </p>
                            <div className="pb-empty-actions">
                                <button type="button" className="pb-btn-ghost" onClick={handleResetFilters}>
                                    <i className="fas fa-rotate-left" aria-hidden="true"></i> {tr("Reset Filters")}
                                </button>
                                <button
                                    type="button"
                                    className="book-btn pb-empty-book"
                                    onClick={() => {
                                        setSelectedPandit(null);
                                        scrollToElement("pandit-booking-form");
                                    }}
                                >
                                    {tr("Auto-assign Request")}
                                </button>
                            </div>
                        </div>
                    )}
                </section>

                {/* Live Approved Pandit Listings */}
                <ApprovedPanditListings
                    kind="pandit_puja"
                    city={filterCity}
                    onSelectListing={handleSelectLiveListing}
                />

                {/* Booking Form */}
                <PanditBookingForm
                    selectedPandit={selectedPandit}
                    selectedListing={selectedListing}
                    onClearListing={() => setSelectedListing(null)}
                    onClearPandit={() => {
                        setSelectedPandit(null);
                        setSelectedListing(null);
                    }}
                    onScrollToPandits={() => scrollToElement("pandit-directory")}
                    city={formCity}
                    onCityChange={setFormCity}
                    preferredLanguage={formLang}
                    onPreferredLanguageChange={setFormLang}
                    onBooked={() => setActiveStep(0)}
                />
            </div>
        </div>
    );
}
