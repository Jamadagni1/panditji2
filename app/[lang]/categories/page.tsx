import type { Metadata } from "next";
import Link from "@/components/LocalLink";
import SubNavbar from "@/components/SubNavbar";
import { pageMetadata } from "@/lib/i18n/metadata";
import { ALL_CATEGORIES, FALLBACK_SERVICES, type CategoryItem } from "@/lib/marketplace-data";
import { selectRows } from "@/lib/supabase";
import "../marketplace.css";
import { biOf } from "@/lib/i18n/bi";
import { loadDictionary } from "@/lib/i18n/load";
import { DEFAULT_LANG, isLang } from "@/lib/i18n/config";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata(
        (await params).lang,
        "/categories",
        "All Categories | Panditji Seva — Sanatan Dharma Services",
        "Explore all 10 Sanatan Dharma service categories: Pandit Booking, Online Puja, Temple Puja, Astrology, Kundli Matching, Puja Samagri, Religious Events, Pilgrimage, Religious Courses, and Yoga."
    );
}

/** Active categories from the categories table, with icon and link from the built-in list. Built-in list when the table is empty or unreachable. */
async function loadCategories(): Promise<CategoryItem[]> {
    try {
        const rows = await selectRows<{ slug: string; name: string; descr: string }>("categories", "select=slug,name,descr&active=eq.true&order=sort_order.asc&limit=50", 60);
        if (rows.length === 0) return ALL_CATEGORIES;
        return rows.map((row) => {
            const builtIn = ALL_CATEGORIES.find((c) => c.slug === row.slug);
            return {
                slug: row.slug,
                name: row.name,
                desc: row.descr || builtIn?.desc || "",
                icon: builtIn?.icon ?? "fas fa-th-large",
                href: builtIn?.href ?? `/services?category=${encodeURIComponent(row.slug)}`
            };
        });
    } catch (error) {
        console.error("categories load failed", error);
        return ALL_CATEGORIES;
    }
}

export default async function CategoriesPage({ params }: { params: Promise<{ lang: string }> }) {
    const { lang } = await params;
    const code = isLang(lang) ? lang : DEFAULT_LANG;
    const bi = biOf(code, await loadDictionary(code));
    const categories = await loadCategories();

    return (
        <main className="mp-page">
            <SubNavbar>
                <li><Link className="nav-link" href="/services">{bi("सेवाएं", "Services")}</Link></li>
                <li><Link className="nav-link" href="/cart">{bi("कार्ट", "Cart")}</Link></li>
                <li><Link className="nav-link" href="/about">{bi("हमारे बारे में", "About")}</Link></li>
                <li><Link className="nav-link" href="/">{bi("होम", "Home")}</Link></li>
            </SubNavbar>

            <div className="mp-container">
                <nav className="mp-breadcrumbs" aria-label="Breadcrumb">
                    <Link href="/">{bi("होम", "Home")}</Link>
                    <span aria-hidden="true">/</span>
                    <span className="mp-crumb-current">{bi("सभी श्रेणियाँ", "All Categories")}</span>
                </nav>

                <header className="mp-hero">
                    <span className="mp-eyebrow">
                        <i className="fas fa-th-large" aria-hidden="true" />
                        {bi("10 प्रमुख श्रेणियाँ", "10 Core Categories")}
                    </span>
                    <h1 className="mp-title">
                        {bi("सभी धार्मिक एवं आध्यात्मिक सेवा श्रेणियाँ", "Explore All Service Categories")}
                    </h1>
                    <p className="mp-subtitle">
                        {bi("हर श्रेणी के अंतर्गत सत्यापित सेवा प्रदाता, स्पष्ट शुल्क और सुविधाजनक ऑनलाइन व ऑफलाइन बुकिंग विकल्प।", "Browse every Sanatan Dharma offering across rituals, temple pujas, Vedic consultations, sacred goods, learning, and pilgrimage.")}
                    </p>
                    <div className="mp-hero-actions">
                        <Link href="/services" className="mp-btn">
                            <i className="fas fa-search" aria-hidden="true" />
                            {bi("सभी सेवाएं फ़िल्टर करें", "Browse & Filter All Services")}
                        </Link>
                        <Link href="/track-booking" className="mp-btn-ghost">
                            <i className="fas fa-route" aria-hidden="true" />
                            {bi("बुकिंग ट्रैक करें", "Track Booking")}
                        </Link>
                    </div>
                </header>

                <section className="mp-grid">
                    {categories.map((category, index) => {
                        const relatedServices = FALLBACK_SERVICES.filter(
                            (svc) => svc.category === category.slug
                        );
                        return (
                            <article key={category.slug} className="mp-card mp-card-interactive">
                                <div className="mp-card-head">
                                    <div className="mp-card-icon" aria-hidden="true">
                                        <i className={category.icon} />
                                    </div>
                                    <span className="mp-badge mp-badge-gold">
                                        #{String(index + 1).padStart(2, "0")}
                                    </span>
                                </div>

                                <div>
                                    <h2 className="mp-card-title">{category.name}</h2>
                                    <p className="mp-card-desc mp-mt-xs">
                                        {category.desc}
                                    </p>
                                </div>

                                {relatedServices.length > 0 && (
                                    <div className="mp-chips">
                                        {relatedServices.slice(0, 3).map((svc) => (
                                            <Link
                                                key={svc.slug}
                                                href={`/services/${svc.slug}`}
                                                className="mp-chip"
                                            >
                                                {svc.name}
                                            </Link>
                                        ))}
                                    </div>
                                )}

                                <div className="mp-card-footer">
                                    <Link href={category.href} className="mp-btn mp-btn-sm">
                                        {bi("श्रेणी खोलें", "Explore")}
                                        <i className="fas fa-arrow-right" aria-hidden="true" />
                                    </Link>
                                    {relatedServices.length > 0 && (
                                        <Link
                                            href={`/services?category=${encodeURIComponent(category.slug)}`}
                                            className="mp-btn-ghost mp-btn-sm"
                                        >
                                            {relatedServices.length} {relatedServices.length === 1 ? "listing" : "listings"}
                                        </Link>
                                    )}
                                </div>
                            </article>
                        );
                    })}
                </section>

                <section className="mp-section">
                    <div className="mp-callout">
                        <div>
                            <h2 className="mp-section-title mp-mb-xs">
                                {bi("सही पूजा या सेवा चुनने में सहायता चाहिए?", "Need Help Choosing the Right Ritual or Service?")}
                            </h2>
                            <p className="mp-section-sub mp-mt-0">
                                {bi("हमारी टीम आपको सही मुहूर्त, पूजा विधि और पैकेज चुनने में मार्गदर्शन देगी।", "Reach out to our support team for guidance on auspicious muhurat, samagri kits, or custom arrangements.")}
                            </p>
                        </div>
                        <div className="mp-inline-actions">
                            <Link href="/support" className="mp-btn">
                                <i className="fas fa-headset" aria-hidden="true" />
                                {bi("सहायता प्राप्त करें", "Get Help")}
                            </Link>
                            <Link href="/faq" className="mp-btn-ghost">
                                <i className="fas fa-circle-question" aria-hidden="true" />
                                {bi("अक्सर पूछे जाने वाले प्रश्न", "FAQs")}
                            </Link>
                        </div>
                    </div>
                </section>
            </div>
        </main>
    );
}
