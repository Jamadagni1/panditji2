"use client";
import type { ReactNode } from "react";
import Link from "@/components/LocalLink";
import { useLang } from "@/lib/lang";
import type { TempleItem } from "@/lib/online-puja-data";
import type { HomeBanner, HomeService, HomeVendor } from "./live-data";

const isInternal = (href: string) => href.startsWith("/");
const rupees = (paise: number) => `₹${new Intl.NumberFormat("en-IN").format(Math.round(paise / 100))}`;

function Action({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
    if (isInternal(href)) return <Link href={href} className={className}>{children}</Link>;
    return <a href={href} className={className} target="_blank" rel="noopener noreferrer">{children}</a>;
}

/** Admin announcements (date window applied on the server). Renders nothing when empty. */
export function Announcements({ items }: { items: HomeBanner[] }) {
    const { tr } = useLang();
    if (items.length === 0) return null;
    return (
        <div className="home-announcements" role="region" aria-label={tr("सूचनाएं")}>
            {items.map((item) => (
                <div key={item.id} className="home-announcement">
                    <strong>{item.title}</strong>
                    {item.subtitle && <span>{item.subtitle}</span>}
                    {item.link && <Action href={item.link} className="home-announcement-link">{tr("विवरण देखें")}</Action>}
                </div>
            ))}
        </div>
    );
}

/** Festival and offer banners. Renders nothing when no banner is in its date window. */
export function FestivalOffers({ items }: { items: HomeBanner[] }) {
    const { tr } = useLang();
    if (items.length === 0) return null;
    return (
        <section id="offers" className="section">
            <div className="container">
                <div className="section-header">
                    <h2 className="section-title">{tr("उत्सव व विशेष प्रस्ताव")}</h2>
                </div>
                <div className="pandits-grid">
                    {items.map((item) => (
                        <div className="pandit-card" key={item.id}>
                            {item.imageUrl && <img className="live-photo" src={item.imageUrl} alt="" loading="lazy" />}
                            <h3>{item.title}</h3>
                            {item.subtitle && <p>{item.subtitle}</p>}
                            {item.link && <Action href={item.link} className="puja-book-btn pandit-book-btn">{tr("विवरण देखें")}</Action>}
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

/** Approved, featured vendors from the database. Renders nothing when none are featured. */
export function FeaturedProviders({ items }: { items: HomeVendor[] }) {
    const { tr } = useLang();
    if (items.length === 0) return null;
    return (
        <section id="providers" className="section">
            <div className="container">
                <div className="section-header">
                    <h2 className="section-title">{tr("सत्यापित सेवा प्रदाता")}</h2>
                    <p className="section-subtitle">{tr("हमारे चुनिंदा सत्यापित प्रदाता")}</p>
                </div>
                <div className="pandits-grid">
                    {items.map((vendor) => (
                        <div className="pandit-card" key={vendor.id}>
                            <div className="pandit-avatar">
                                {vendor.photoUrl ? (
                                    <img src={vendor.photoUrl} alt={vendor.name} loading="lazy" />
                                ) : (
                                    <i className="fas fa-user-circle" aria-hidden="true"></i>
                                )}
                            </div>
                            <h3>{vendor.name}</h3>
                            <p>{[vendor.category, vendor.city].filter(Boolean).join(" · ")}</p>
                            {vendor.rating > 0 && (
                                <p className="rating"><i className="fas fa-star" aria-hidden="true"></i> <span>{vendor.rating.toFixed(1)}</span></p>
                            )}
                            {vendor.bio && <p>{vendor.bio.slice(0, 160)}</p>}
                            <Link href={`/services?q=${encodeURIComponent(vendor.name)}`} className="puja-book-btn pandit-book-btn">
                                {tr("सेवाएं देखें")}
                            </Link>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

/** Popular services from service_catalog (approved and active). Renders nothing when empty. */
export function PopularServices({ items }: { items: HomeService[] }) {
    const { tr } = useLang();
    if (items.length === 0) return null;
    return (
        <section id="popular-pujas" className="section">
            <div className="container">
                <div className="section-header">
                    <h2 className="section-title">{tr("लोकप्रिय पूजा व सेवाएं")}</h2>
                    <p className="section-subtitle">{tr("सत्यापित प्रदाताओं की सबसे अधिक बुक की गई सेवाएं")}</p>
                </div>
                <div className="pandits-grid">
                    {items.map((service) => (
                        <div className="pandit-card" key={service.slug}>
                            {service.photoUrl && <img className="live-photo" src={service.photoUrl} alt="" loading="lazy" />}
                            <h3>{service.name}</h3>
                            {service.tag && <p>{service.tag}</p>}
                            {service.pricePaise > 0 && <p className="live-price">{tr("से शुरू")} {rupees(service.pricePaise)}</p>}
                            <Link href={`/services/${service.slug}`} className="puja-book-btn pandit-book-btn">{tr("विवरण व बुकिंग")}</Link>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

/** Temples from the temple list (DB or its built-in fallback). */
export function PopularTemples({ items }: { items: TempleItem[] }) {
    const { tr } = useLang();
    if (items.length === 0) return null;
    return (
        <section id="temples" className="section">
            <div className="container">
                <div className="section-header">
                    <h2 className="section-title">{tr("लोकप्रिय मंदिर")}</h2>
                    <p className="section-subtitle">{tr("मंदिर में पूजा या संकल्प के लिए")}</p>
                </div>
                <div className="pandits-grid">
                    {items.map((temple) => (
                        <div className="pandit-card" key={temple.id}>
                            <h3>{temple.name}</h3>
                            <p>{[temple.city, temple.state].filter(Boolean).join(", ")}</p>
                            {temple.deity && <p>{temple.deity}</p>}
                            <Link href="/online-puja" className="puja-book-btn pandit-book-btn">{tr("मंदिर पूजा बुक करें")}</Link>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
