import type { Metadata } from "next";
import Link from "next/link";
import SubNavbar from "@/components/SubNavbar";
import { DEFAULT_LANG, isLang, withLang } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/i18n/metadata";
import { FAQ_ITEMS } from "@/lib/marketplace-data";
import "../marketplace.css";
import "../content-pages.css";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata(
        (await params).lang,
        "/faq",
        "Frequently Asked Questions | Panditji Seva",
        "Find answers about Pandit Booking, Online Temple Puja, Samagri, Prasad delivery, payments, refunds, and partner verification."
    );
}

export default async function FaqPage({ params }: { params: Promise<{ lang: string }> }) {
    const rawLang = (await params).lang;
    const lang = isLang(rawLang) ? rawLang : DEFAULT_LANG;
    const isHi = lang === "hi";

    const faqSchema = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: FAQ_ITEMS.map((item) => ({
            "@type": "Question",
            name: item.q,
            acceptedAnswer: {
                "@type": "Answer",
                text: item.a
            }
        }))
    };

    return (
        <>
            <SubNavbar />
            <main className="mp-page cp-page">
                <div className="mp-container-narrow">
                    <script
                        type="application/ld+json"
                        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
                    />

                    <section className="mp-hero">
                        <span className="mp-eyebrow">
                            <i className="fas fa-question-circle" aria-hidden="true"></i>{" "}
                            {isHi ? "सामान्य प्रश्न" : "FAQs"}
                        </span>
                        <h1 className="mp-title">
                            {isHi ? "अक्सर पूछे जाने वाले प्रश्न" : "Frequently Asked Questions"}
                        </h1>
                        <p className="mp-subtitle">
                            {isHi
                                ? "पंडित बुकिंग, ऑनलाइन पूजा, पूजा सामग्री, प्रसाद, भुगतान, रद्दीकरण और वेरिफ़ाइड सर्विस प्रोवाइडर से जुड़े सभी महत्वपूर्ण उत्तर।"
                                : "Everything you need to know about Pandit Booking, Online Temple Puja, Samagri, Prasad, payments, cancellations, and provider verification."}
                        </p>
                    </section>

                    <section aria-label={isHi ? "प्रश्न सूची" : "FAQ list"} className="mp-accordion">
                        {FAQ_ITEMS.map((item, idx) => (
                            <details
                                key={`${idx}-${item.q}`}
                                className="mp-accordion-item"
                                open={idx === 0}
                            >
                                <summary className="mp-accordion-summary">
                                    <span>{item.q}</span>
                                </summary>
                                <div className="mp-accordion-body">
                                    {item.category && (
                                        <span className="mp-badge mp-badge-gold" style={{ marginBottom: 10 }}>
                                            {item.category}
                                        </span>
                                    )}
                                    <p>{item.a}</p>
                                </div>
                            </details>
                        ))}
                    </section>

                    <section
                        className="mp-card mp-card-lg"
                        style={{
                            marginTop: 28,
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: 16,
                            flexWrap: "wrap"
                        }}
                    >
                        <div>
                            <h2 className="mp-card-title" style={{ marginBottom: 4 }}>
                                {isHi ? "क्या आपका प्रश्न यहाँ नहीं मिला?" : "Still have a question?"}
                            </h2>
                            <p className="mp-card-desc">
                                {isHi
                                    ? "हमारी सहायता टीम से सीधे संपर्क करें या WhatsApp पर संदेश भेजें।"
                                    : "Reach out to our support team directly and we will be happy to assist."}
                            </p>
                        </div>
                        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                            <Link href={withLang(lang, "/support")} className="mp-btn">
                                {isHi ? "सहायता प्राप्त करें" : "Help & Support"}
                            </Link>
                            <Link href={withLang(lang, "/contact")} className="mp-btn-ghost">
                                {isHi ? "संपर्क करें" : "Contact Us"}
                            </Link>
                        </div>
                    </section>
                </div>
            </main>
        </>
    );
}
