import type { Metadata } from "next";
import Link from "next/link";
import SubNavbar from "@/components/SubNavbar";
import SupportForm from "@/components/support/SupportForm";
import { getSiteConfig } from "@/lib/content";
import { DEFAULT_LANG, isLang, withLang } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/i18n/metadata";
import "../marketplace.css";
import "../content-pages.css";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata(
        (await params).lang,
        "/contact",
        "Contact Us | Panditji Seva",
        "Reach Panditji Seva for Pandit Booking, Online Temple Puja, Astrology, Samagri orders, and partner enquiries."
    );
}

export default async function ContactPage({ params }: { params: Promise<{ lang: string }> }) {
    const rawLang = (await params).lang;
    const lang = isLang(rawLang) ? rawLang : DEFAULT_LANG;
    const isHi = lang === "hi";
    const config = await getSiteConfig();
    const cleanWhatsapp = (config.whatsapp || "919413678955").replace(/\D/g, "");
    const whatsappHref = `https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(
        isHi ? "नमस्ते, मुझे Panditji Seva से जानकारी चाहिए।" : "Hello, I would like to connect with Panditji Seva."
    )}`;

    return (
        <>
            <SubNavbar />
            <main className="mp-page cp-page">
                <div className="mp-container">
                <section className="mp-hero">
                    <span className="mp-eyebrow">
                        <i className="fas fa-phone-alt" aria-hidden="true"></i>{" "}
                        {isHi ? "संपर्क करें" : "Contact Us"}
                    </span>
                    <h1 className="mp-title">{isHi ? "हम आपकी सेवा में उपलब्ध हैं" : "Get in Touch with Panditji Seva"}</h1>
                    <p className="mp-subtitle">
                        {isHi
                            ? "पंडित बुकिंग, ऑनलाइन मंदिर पूजा, ज्योतिष परामर्श, पूजा सामग्री या पार्टनरशिप से जुड़े किसी भी प्रश्न के लिए हमसे संपर्क करें।"
                            : "Reach out for Pandit Booking, Online Temple Puja, Astrology consultations, Puja Samagri orders, or partner onboarding."}
                    </p>
                </section>

                <section className="mp-grid" aria-label={isHi ? "संपर्क माध्यम" : "Contact channels"}>
                    <article className="mp-card">
                        <h3>
                            <i className="fas fa-phone" aria-hidden="true"></i>{" "}
                            {isHi ? "फ़ोन सहायता" : "Phone Support"}
                        </h3>
                        <p style={{ marginTop: 8 }}>
                            <a href={`tel:${config.phone_tel}`} style={{ color: "var(--gold)", textDecoration: "none", fontWeight: 600 }}>
                                {config.phone_display}
                            </a>
                        </p>
                        <p style={{ color: "var(--muted)", fontSize: "0.9rem", marginTop: 6 }}>
                            {isHi ? "प्रतिदिन सुबह 7:00 से रात 9:00 बजे (IST)" : "Daily 7:00 AM – 9:00 PM IST"}
                        </p>
                    </article>

                    <article className="mp-card">
                        <h3>
                            <i className="fab fa-whatsapp" aria-hidden="true"></i>{" "}
                            WhatsApp
                        </h3>
                        <p style={{ marginTop: 8 }}>
                            <a
                                href={whatsappHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ color: "var(--gold)", textDecoration: "none", fontWeight: 600 }}
                            >
                                {isHi ? "WhatsApp पर संदेश भेजें" : "Chat on WhatsApp"}
                            </a>
                        </p>
                        <p style={{ color: "var(--muted)", fontSize: "0.9rem", marginTop: 6 }}>
                            {isHi ? "त्वरित बुकिंग सहायता व अपडेट्स" : "Fastest booking assistance & updates"}
                        </p>
                    </article>

                    <article className="mp-card">
                        <h3>
                            <i className="fas fa-envelope" aria-hidden="true"></i>{" "}
                            {isHi ? "ईमेल" : "Email"}
                        </h3>
                        <p style={{ marginTop: 8 }}>
                            <a href={`mailto:${config.email}`} style={{ color: "var(--gold)", textDecoration: "none", fontWeight: 600 }}>
                                {config.email}
                            </a>
                        </p>
                        <p style={{ color: "var(--muted)", fontSize: "0.9rem", marginTop: 6 }}>
                            {isHi ? "24 कार्य घंटों के भीतर उत्तर" : "Response within 24 business hours"}
                        </p>
                    </article>

                    <article className="mp-card">
                        <h3>
                            <i className="fas fa-map-marker-alt" aria-hidden="true"></i>{" "}
                            {isHi ? "पता एवं सेवा क्षेत्र" : "Address & Service Area"}
                        </h3>
                        <p style={{ marginTop: 8, color: "var(--text-secondary)" }}>
                            {isHi
                                ? "पंडितजी सेवा मार्केटप्लेस, जयपुर, राजस्थान, भारत (302001)"
                                : "Panditji Seva Marketplace, Jaipur, Rajasthan, India (302001)"}
                        </p>
                        <p style={{ color: "var(--muted)", fontSize: "0.9rem", marginTop: 6 }}>
                            {isHi
                                ? "ऑनलाइन सेवाएँ पूरे भारत में · स्थानीय पंडित बुकिंग सत्यापित शहरों में"
                                : "Online services across India · Local Pandit Booking in verified launch cities"}
                        </p>
                    </article>
                </section>

                <section style={{ marginTop: 28 }}>
                    <SupportForm
                        topic="contact"
                        heading={isHi ? "हमें संदेश भेजें" : "Send Us a Message"}
                        subtitle={
                            isHi
                                ? "नीचे विवरण भरें — हमारी टीम जल्द से जल्द आपसे संपर्क करेगी।"
                                : "Fill in your details below and our support desk will get back to you promptly."
                        }
                    />
                </section>

                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 20 }}>
                    <Link href={withLang(lang, "/support")} className="mp-btn-ghost">
                        {isHi ? "सहायता व शिकायत" : "Help & Complaints"}
                    </Link>
                    <Link href={withLang(lang, "/faq")} className="mp-btn-ghost">
                        {isHi ? "अक्सर पूछे जाने वाले प्रश्न" : "FAQs"}
                    </Link>
                    <Link href={withLang(lang, "/become-a-partner")} className="mp-btn-ghost">
                        {isHi ? "पार्टनर बनें" : "Become a Partner"}
                    </Link>
                </div>
                </div>
            </main>
        </>
    );
}
