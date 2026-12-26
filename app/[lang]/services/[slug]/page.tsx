import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "@/components/LocalLink";
import SubNavbar from "@/components/SubNavbar";
import ServiceDetailActions from "@/components/marketplace/ServiceDetailActions";
import { loadServiceBySlug } from "@/app/api/services/_lib/catalog";
import { LANGS } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/i18n/metadata";
import { ALL_CATEGORIES, FALLBACK_SERVICES } from "@/lib/marketplace-data";
import "../../marketplace.css";
import "../services.css";

const formatRupees = (paise: number) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: paise % 100 === 0 ? 0 : 2
    }).format(paise / 100);

const categoryMap = new Map(ALL_CATEGORIES.map((c) => [c.slug, c]));

const cartKindForCategory = (category: string): "service" | "product" | "event" | "pilgrimage" => {
    if (category === "samagri") return "product";
    if (category === "events") return "event";
    if (category === "pilgrimage") return "pilgrimage";
    return "service";
};

const safeJsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");

export function generateStaticParams() {
    return LANGS.flatMap((l) =>
        FALLBACK_SERVICES.map((svc) => ({ lang: l.code, slug: svc.slug }))
    );
}

export async function generateMetadata({
    params
}: {
    params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
    const { lang, slug } = await params;
    const found = await loadServiceBySlug(slug);
    if (!found) {
        return pageMetadata(lang, `/services/${slug}`, "Service Not Found | Panditji Seva");
    }
    const svc = found.svc;
    return pageMetadata(
        lang,
        `/services/${svc.slug}`,
        `${svc.name} — ${formatRupees(svc.pricePaise)} | Panditji Seva`,
        svc.desc
    );
}

export default async function ServiceDetailPage({
    params
}: {
    params: Promise<{ lang: string; slug: string }>;
}) {
    const { lang, slug } = await params;
    const found = await loadServiceBySlug(slug);
    if (!found) notFound();
    const { svc, reviews } = found;

    const isHi = lang === "hi";
    const category = categoryMap.get(svc.category);
    const related = FALLBACK_SERVICES.filter(
        (item) => item.slug !== svc.slug && (item.category === svc.category || item.serviceType === svc.serviceType)
    ).slice(0, 3);

    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://panditjiseva.in";
    const jsonLd = [
        {
            "@context": "https://schema.org",
            "@type": "Service",
            name: svc.name,
            description: svc.desc,
            serviceType: svc.tag,
            provider: {
                "@type": "Organization",
                name: svc.providerName
            },
            areaServed: svc.cities.map((city) => ({ "@type": "City", name: city })),
            offers: {
                "@type": "Offer",
                priceCurrency: "INR",
                price: (svc.pricePaise / 100).toFixed(2),
                availability: "https://schema.org/InStock",
                url: `${baseUrl}/${lang}/services/${svc.slug}`
            },
            ...(svc.reviewCount > 0
                ? {
                      aggregateRating: {
                          "@type": "AggregateRating",
                          ratingValue: svc.rating,
                          reviewCount: svc.reviewCount
                      }
                  }
                : {})
        },
        {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: `${baseUrl}/${lang}` },
                { "@type": "ListItem", position: 2, name: "Services", item: `${baseUrl}/${lang}/services` },
                { "@type": "ListItem", position: 3, name: svc.name, item: `${baseUrl}/${lang}/services/${svc.slug}` }
            ]
        }
    ];

    return (
        <main className="mp-page">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
            />

            <SubNavbar>
                <li><Link className="nav-link" href="/services">{isHi ? "सभी सेवाएं" : "Services"}</Link></li>
                <li><Link className="nav-link" href="/categories">{isHi ? "श्रेणियाँ" : "Categories"}</Link></li>
                <li><Link className="nav-link" href="/cart">{isHi ? "कार्ट" : "Cart"}</Link></li>
                <li><Link className="nav-link" href="/">{isHi ? "होम" : "Home"}</Link></li>
            </SubNavbar>

            <div className="mp-container">
                <nav className="mp-breadcrumbs" aria-label="Breadcrumb">
                    <Link href="/">{isHi ? "होम" : "Home"}</Link>
                    <span aria-hidden="true">/</span>
                    <Link href="/services">{isHi ? "सेवाएं" : "Services"}</Link>
                    <span aria-hidden="true">/</span>
                    <span className="mp-crumb-current">{svc.name}</span>
                </nav>

                <div className="mp-split">
                    {/* Left: Detailed Service Information */}
                    <div className="mp-stack">
                        {svc.photoUrl && <img src={svc.photoUrl} alt={svc.name} className="svc-photo" />}

                        <article className="mp-card mp-card-lg mp-card-featured">
                            <div className="mp-chips">
                                <span className="mp-badge mp-badge-gold">
                                    <i className={category?.icon ?? "fas fa-om"} aria-hidden="true" />
                                    {category?.name ?? svc.category}
                                </span>
                                <span className="mp-badge mp-badge-accent">{svc.tag}</span>
                                {svc.reviewCount > 0 && (
                                    <span className="mp-badge mp-badge-success">
                                        <i className="fas fa-star" aria-hidden="true" />
                                        {svc.rating.toFixed(1)} ({svc.reviewCount} {isHi ? "समीक्षाएं" : "reviews"})
                                    </span>
                                )}
                            </div>

                            <h1 className="mp-title mp-title-start">
                                {svc.name}
                            </h1>

                            <p className="mp-card-desc mp-lead">{svc.desc}</p>

                            <div className="mp-card-meta">
                                <span>
                                    <i className="fas fa-clock" aria-hidden="true" />
                                    {isHi ? "अवधि:" : "Duration:"} <strong>{svc.duration}</strong>
                                </span>
                                <span>
                                    <i className="fas fa-globe" aria-hidden="true" />
                                    {svc.serviceType === "both"
                                        ? "Online & Offline"
                                        : svc.serviceType === "online"
                                          ? "Online"
                                          : "Offline / In-Person"}
                                </span>
                                <span>
                                    <i className="fas fa-user-check" aria-hidden="true" />
                                    {svc.providerName}
                                </span>
                            </div>
                        </article>

                        {/* Included / Excluded */}
                        <div className="mp-grid-2">
                            <article className="mp-card">
                                <h2 className="mp-card-title">
                                    <i className="fas fa-circle-check mp-ico mp-ico-success" aria-hidden="true" />
                                    {isHi ? "क्या-क्या शामिल है" : "What Is Included"}
                                </h2>
                                <ul className="mp-list mp-list-check">
                                    {svc.includes.map((line) => (
                                        <li key={line}>
                                            <i className="fas fa-check" aria-hidden="true" />
                                            <span>{line}</span>
                                        </li>
                                    ))}
                                </ul>
                            </article>

                            <article className="mp-card">
                                <h2 className="mp-card-title">
                                    <i className="fas fa-circle-xmark mp-ico mp-ico-danger" aria-hidden="true" />
                                    {isHi ? "क्या-क्या शामिल नहीं है" : "What Is Excluded"}
                                </h2>
                                <ul className="mp-list mp-list-cross">
                                    {svc.excludes.map((line) => (
                                        <li key={line}>
                                            <i className="fas fa-xmark" aria-hidden="true" />
                                            <span>{line}</span>
                                        </li>
                                    ))}
                                </ul>
                            </article>
                        </div>

                        {reviews.length > 0 && (
                            <article className="mp-card">
                                <h2 className="mp-card-title">{isHi ? "ग्राहक समीक्षाएं" : "Customer Reviews"}</h2>
                                <ul className="mp-list">
                                    {reviews.map((review) => (
                                        <li key={review.id}>
                                            <strong>{review.name}</strong>
                                            {review.city ? `, ${review.city}` : ""} · {"★".repeat(review.rating)}{" "}
                                            <span className="mp-hint">{review.created_at.slice(0, 10)}</span>
                                            <p className="mp-card-desc">{review.body}</p>
                                        </li>
                                    ))}
                                </ul>
                            </article>
                        )}

                        {/* Samagri Responsibility & Provider Info */}
                        <div className="mp-grid-2">
                            <article className="mp-card">
                                <h2 className="mp-card-title">
                                    <i className="fas fa-mortar-pestle mp-ico mp-ico-gold" aria-hidden="true" />
                                    {isHi ? "पूजा सामग्री की व्यवस्था" : "Samagri Responsibility"}
                                </h2>
                                <p className="mp-card-desc">{svc.samagriProvider}</p>
                                <Link href="/samagri" className="mp-btn-ghost mp-btn-sm mp-self-start">
                                    {isHi ? "पूजा सामग्री देखें" : "Browse Puja Samagri"}
                                </Link>
                            </article>

                            <article className="mp-card">
                                <h2 className="mp-card-title">
                                    <i className="fas fa-shield-halved mp-ico mp-ico-gold" aria-hidden="true" />
                                    {isHi ? "सेवा प्रदाता जानकारी" : "Service Provider Info"}
                                </h2>
                                <p className="mp-card-desc">
                                    <strong>{svc.providerName}</strong> — Admin-verified partner adhering to authentic Vedic traditions and transparent pricing.
                                </p>
                                <div className="mp-chips">
                                    {svc.languages.map((l) => (
                                        <span key={l} className="mp-chip">{l}</span>
                                    ))}
                                </div>
                            </article>
                        </div>

                        {/* Cities & Cancellation Policy */}
                        <article className="mp-card">
                            <h2 className="mp-card-title">
                                <i className="fas fa-location-dot mp-ico mp-ico-gold" aria-hidden="true" />
                                {isHi ? "उपलब्ध शहर / ऑनलाइन क्षेत्र" : "Available Cities & Coverage"}
                            </h2>
                            <div className="mp-chips">
                                {svc.cities.map((c) => (
                                    <span key={c} className="mp-chip">{c}</span>
                                ))}
                            </div>
                        </article>

                        <article className="mp-card">
                            <h2 className="mp-card-title">
                                <i className="fas fa-rotate-left mp-ico mp-ico-gold" aria-hidden="true" />
                                {isHi ? "रद्दीकरण एवं रिफंड नीति" : "Cancellation Policy"}
                            </h2>
                            <p className="mp-card-desc">{svc.cancellationPolicy}</p>
                            <div className="mp-inline-actions">
                                <Link href="/refund-policy" className="mp-btn-ghost mp-btn-sm">
                                    {isHi ? "पूर्ण रिफंड नीति पढ़ें" : "Full Refund Policy"}
                                </Link>
                                <Link href="/support" className="mp-btn-ghost mp-btn-sm">
                                    {isHi ? "प्रश्न पूछें" : "Ask Support"}
                                </Link>
                            </div>
                        </article>
                    </div>

                    {/* Right: Sticky Booking & Price Summary */}
                    <aside className="mp-summary mp-summary-sticky">
                        <div className="mp-summary-title">
                            <i className="fas fa-tag" aria-hidden="true" />
                            {isHi ? "बुकिंग सारांश" : "Booking Summary"}
                        </div>

                        <div>
                            <div className="mp-price mp-price-lg">
                                {formatRupees(svc.pricePaise)}
                            </div>
                            <span className="mp-price-unit">
                                {isHi ? "शुरुआती शुल्क (अंतिम राशि चयन के अनुसार)" : "Starting price · transparent breakdown at checkout"}
                            </span>
                        </div>

                        <hr className="mp-divider mp-divider-tight" />

                        <div className="mp-summary-row">
                            <span>{isHi ? "अवधि" : "Duration"}</span>
                            <strong>{svc.duration}</strong>
                        </div>
                        <div className="mp-summary-row">
                            <span>{isHi ? "प्रकार" : "Mode"}</span>
                            <strong>
                                {svc.serviceType === "both"
                                    ? "Online / Offline"
                                    : svc.serviceType === "online"
                                      ? "Online"
                                      : "Offline"}
                            </strong>
                        </div>
                        <div className="mp-summary-row">
                            <span>{isHi ? "रेटिंग" : "Rating"}</span>
                            <strong>
                                {svc.reviewCount > 0
                                    ? `${svc.rating.toFixed(1)} ★ (${svc.reviewCount})`
                                    : isHi
                                      ? "अभी कोई समीक्षा नहीं"
                                      : "No reviews yet"}
                            </strong>
                        </div>
                        <div className="mp-summary-row">
                            <span>{isHi ? "भाषाएं" : "Languages"}</span>
                            <strong className="mp-text-end">
                                {svc.languages.slice(0, 3).join(", ")}
                                {svc.languages.length > 3 ? ` +${svc.languages.length - 3}` : ""}
                            </strong>
                        </div>

                        <hr className="mp-divider mp-divider-tight" />

                        <ServiceDetailActions
                            id={svc.id}
                            slug={svc.slug}
                            name={svc.name}
                            tag={svc.tag}
                            pricePaise={svc.pricePaise}
                            bookingHref={svc.bookingHref}
                            kind={cartKindForCategory(svc.category)}
                        />

                        <p className="mp-summary-note">
                            <i className="fas fa-lock" aria-hidden="true" />{" "}
                            {isHi
                                ? "आपके विवरण और कुंडली जानकारी पूरी तरह सुरक्षित रखी जाती है।"
                                : "Your booking and personal details remain strictly private. Requests confirm directly with status tracking."}
                        </p>
                    </aside>
                </div>

                {/* Related Services */}
                {related.length > 0 && (
                    <section className="mp-section">
                        <div className="mp-section-head">
                            <h2 className="mp-section-title">{isHi ? "अन्य संबंधित सेवाएं" : "Related Services"}</h2>
                            <Link href="/services" className="mp-btn-ghost mp-btn-sm">
                                {isHi ? "सभी देखें" : "View All"}
                            </Link>
                        </div>
                        <div className="mp-grid">
                            {related.map((item) => (
                                <Link
                                    key={item.slug}
                                    href={`/services/${item.slug}`}
                                    className="mp-card mp-card-interactive mp-card-link"
                                >
                                    <div className="mp-card-head">
                                        <h3 className="mp-card-title">{item.name}</h3>
                                        <span className="mp-badge mp-badge-gold">{formatRupees(item.pricePaise)}</span>
                                    </div>
                                    <p className="mp-card-desc">{item.desc}</p>
                                    <div className="mp-card-meta">
                                        <span><i className="fas fa-clock" aria-hidden="true" /> {item.duration}</span>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </main>
    );
}
