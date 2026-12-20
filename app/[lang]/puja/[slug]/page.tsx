import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "@/components/LocalLink";
import SubNavbar from "@/components/SubNavbar";
import { LANGS } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/i18n/metadata";
import { SEO_LANDING_PAGES, type SeoLandingPage } from "@/lib/marketplace-data";
import "../../marketplace.css";

const formatRupees = (paise: number) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: paise % 100 === 0 ? 0 : 2
    }).format(paise / 100);

const safeJsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");

export function generateStaticParams() {
    return LANGS.flatMap((l) =>
        SEO_LANDING_PAGES.map((page) => ({ lang: l.code, slug: page.slug }))
    );
}

export async function generateMetadata({
    params
}: {
    params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
    const { lang, slug } = await params;
    const page = SEO_LANDING_PAGES.find((item) => item.slug === slug);
    if (!page) {
        return pageMetadata(lang, `/puja/${slug}`, "Puja Service | Panditji Seva");
    }
    return pageMetadata(lang, `/puja/${page.slug}`, page.title, page.metaDescription);
}

function buildJsonLd(page: SeoLandingPage, lang: string) {
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://panditjiseva.in";
    const canonical = `${baseUrl}/${lang}/puja/${page.slug}`;

    const schema: unknown[] = [
        {
            "@context": "https://schema.org",
            "@type": "Service",
            name: page.h1,
            description: page.metaDescription,
            serviceType: page.serviceName,
            provider: {
                "@type": "Organization",
                name: "Panditji Seva",
                url: baseUrl
            },
            areaServed: {
                "@type": "Place",
                name: page.city
            },
            offers: {
                "@type": "Offer",
                priceCurrency: "INR",
                price: (page.startingPricePaise / 100).toFixed(2),
                availability: "https://schema.org/InStock",
                url: canonical
            }
        },
        {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: `${baseUrl}/${lang}` },
                { "@type": "ListItem", position: 2, name: "Services", item: `${baseUrl}/${lang}/services` },
                { "@type": "ListItem", position: 3, name: page.h1, item: canonical }
            ]
        }
    ];

    if (page.faqs.length > 0) {
        schema.push({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: page.faqs.map((faq) => ({
                "@type": "Question",
                name: faq.q,
                acceptedAnswer: {
                    "@type": "Answer",
                    text: faq.a
                }
            }))
        });
    }

    return schema;
}

export default async function SeoPujaLandingPage({
    params
}: {
    params: Promise<{ lang: string; slug: string }>;
}) {
    const { lang, slug } = await params;
    const page = SEO_LANDING_PAGES.find((item) => item.slug === slug);
    if (!page) notFound();

    const isHi = lang === "hi";
    const others = SEO_LANDING_PAGES.filter((item) => item.slug !== page.slug).slice(0, 4);

    return (
        <main className="mp-page">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: safeJsonLd(buildJsonLd(page, lang)) }}
            />

            <SubNavbar>
                <li><Link className="nav-link" href="/services">{isHi ? "सेवाएं" : "Services"}</Link></li>
                <li><Link className="nav-link" href="/pandit-booking">{isHi ? "पंडित बुकिंग" : "Pandit Booking"}</Link></li>
                <li><Link className="nav-link" href="/online-puja">{isHi ? "ऑनलाइन पूजा" : "Online Puja"}</Link></li>
                <li><Link className="nav-link" href="/">{isHi ? "होम" : "Home"}</Link></li>
            </SubNavbar>

            <div className="mp-container">
                <nav className="mp-breadcrumbs" aria-label="Breadcrumb">
                    <Link href="/">{isHi ? "होम" : "Home"}</Link>
                    <span aria-hidden="true">/</span>
                    <Link href="/services">{isHi ? "सेवाएं" : "Services"}</Link>
                    <span aria-hidden="true">/</span>
                    <span className="mp-crumb-current">{page.serviceName} ({page.city})</span>
                </nav>

                <header className="mp-hero">
                    <span className="mp-eyebrow">
                        <i className="fas fa-location-dot" aria-hidden="true" />
                        {page.city} · {page.serviceName}
                    </span>
                    <h1 className="mp-title">{page.h1}</h1>
                    <p className="mp-subtitle">{page.intro}</p>
                    <div className="mp-hero-actions">
                        <Link href={page.ctaHref} className="mp-btn">
                            <i className="fas fa-calendar-check" aria-hidden="true" />
                            {page.ctaLabel}
                        </Link>
                        <Link href="/services" className="mp-btn-ghost">
                            <i className="fas fa-compass" aria-hidden="true" />
                            {isHi ? "सभी सेवाएं देखें" : "Compare All Services"}
                        </Link>
                    </div>
                </header>

                {/* Key Info KPIs */}
                <section className="mp-kpi-grid" aria-label="Service highlights">
                    <div className="mp-kpi">
                        <span className="mp-kpi-label">{isHi ? "शुरुआती शुल्क" : "Starting Price"}</span>
                        <span className="mp-kpi-value">{formatRupees(page.startingPricePaise)}</span>
                        <span className="mp-kpi-sub">{isHi ? "पारदर्शी दक्षिणा" : "Transparent pricing"}</span>
                    </div>
                    <div className="mp-kpi">
                        <span className="mp-kpi-label">{isHi ? "अनुमानित समय" : "Estimated Duration"}</span>
                        <span className="mp-kpi-value" style={{ fontSize: "clamp(1.1rem, 2.5vw, 1.45rem)" }}>{page.duration}</span>
                        <span className="mp-kpi-sub">{isHi ? "मुहूर्त के अनुसार" : "Per auspicious slot"}</span>
                    </div>
                    <div className="mp-kpi">
                        <span className="mp-kpi-label">{isHi ? "सेवा क्षेत्र" : "Service Area"}</span>
                        <span className="mp-kpi-value" style={{ fontSize: "clamp(1.1rem, 2.5vw, 1.45rem)" }}>{page.city}</span>
                        <span className="mp-kpi-sub">{isHi ? "सत्यापित विद्वान" : "Verified providers"}</span>
                    </div>
                    <div className="mp-kpi">
                        <span className="mp-kpi-label">{isHi ? "ट्रैकिंग" : "Booking Status"}</span>
                        <span className="mp-kpi-value" style={{ fontSize: "clamp(1.1rem, 2.5vw, 1.45rem)" }}>7 Steps</span>
                        <span className="mp-kpi-sub">{isHi ? "पूरी पारदर्शिता" : "End-to-end updates"}</span>
                    </div>
                </section>

                {/* Highlights & Booking CTA */}
                <section className="mp-section">
                    <div className="mp-split">
                        <article className="mp-card mp-card-lg">
                            <h2 className="mp-section-title">
                                {isHi ? "मुख्य विशेषताएं" : `Why Book ${page.serviceName} in ${page.city} With Us`}
                            </h2>
                            <ul className="mp-list mp-list-check" style={{ marginTop: "0.4rem" }}>
                                {page.highlights.map((item) => (
                                    <li key={item}>
                                        <i className="fas fa-check-circle" aria-hidden="true" />
                                        <span>{item}</span>
                                    </li>
                                ))}
                            </ul>
                        </article>

                        <aside className="mp-summary">
                            <div className="mp-summary-title">
                                <i className="fas fa-om" aria-hidden="true" />
                                {isHi ? "तुरंत बुकिंग अनुरोध" : "Ready to Book?"}
                            </div>
                            <p className="mp-card-desc">
                                {isHi
                                    ? "अपना पसंदीदा दिनांक, समय और भाषा चुनकर कुछ ही मिनटों में अनुरोध दर्ज करें।"
                                    : "Select your preferred date, time slot, and language via simple dropdown menus to request a verified provider."}
                            </p>
                            <div className="mp-summary-total">
                                <span>{isHi ? "शुरुआती शुल्क" : "Starting from"}</span>
                                <strong>{formatRupees(page.startingPricePaise)}</strong>
                            </div>
                            <Link href={page.ctaHref} className="mp-btn mp-btn-block">
                                {page.ctaLabel}
                                <i className="fas fa-arrow-right" aria-hidden="true" />
                            </Link>
                            <Link href="/track-booking" className="mp-btn-ghost mp-btn-sm mp-btn-block">
                                {isHi ? "पहले से बुक की गई सेवा ट्रैक करें" : "Track Existing Booking"}
                            </Link>
                        </aside>
                    </div>
                </section>

                {/* FAQs */}
                {page.faqs.length > 0 && (
                    <section className="mp-section">
                        <div className="mp-section-head">
                            <h2 className="mp-section-title">
                                {isHi ? "अक्सर पूछे जाने वाले प्रश्न" : "Frequently Asked Questions"}
                            </h2>
                            <Link href="/faq" className="mp-btn-ghost mp-btn-sm">
                                {isHi ? "सभी प्रश्न देखें" : "All FAQs"}
                            </Link>
                        </div>
                        <div className="mp-accordion">
                            {page.faqs.map((faq, idx) => (
                                <details key={faq.q} className="mp-accordion-item" open={idx === 0}>
                                    <summary className="mp-accordion-summary">{faq.q}</summary>
                                    <div className="mp-accordion-body">{faq.a}</div>
                                </details>
                            ))}
                        </div>
                    </section>
                )}

                {/* Other City/Service Landing Pages */}
                <section className="mp-section">
                    <div className="mp-section-head">
                        <h2 className="mp-section-title">
                            {isHi ? "अन्य लोकप्रिय शहर एवं पूजा सेवाएं" : "Explore More City & Service Pages"}
                        </h2>
                    </div>
                    <div className="mp-grid-2">
                        {others.map((other) => (
                            <Link
                                key={other.slug}
                                href={`/puja/${other.slug}`}
                                className="mp-card mp-card-interactive mp-card-link"
                            >
                                <div className="mp-card-head">
                                    <span className="mp-badge mp-badge-gold">{other.city}</span>
                                    <span className="mp-price" style={{ fontSize: "1rem" }}>
                                        {formatRupees(other.startingPricePaise)}
                                    </span>
                                </div>
                                <h3 className="mp-card-title">{other.h1}</h3>
                                <p className="mp-card-desc">{other.metaDescription}</p>
                            </Link>
                        ))}
                    </div>
                </section>
            </div>
        </main>
    );
}
