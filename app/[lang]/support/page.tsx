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
        "/support",
        "Help & Support | Panditji Seva",
        "Get help with bookings, refunds, temple prasad delivery, or register a complaint with Panditji Seva support."
    );
}

export default async function SupportPage({ params }: { params: Promise<{ lang: string }> }) {
    const rawLang = (await params).lang;
    const lang = isLang(rawLang) ? rawLang : DEFAULT_LANG;
    const isHi = lang === "hi";
    const config = await getSiteConfig();
    const cleanWhatsapp = (config.whatsapp || "919413678955").replace(/\D/g, "");
    const whatsappHref = `https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(
        isHi ? "नमस्ते, मुझे अपनी बुकिंग के लिए सहायता चाहिए।" : "Hello, I need help with my Panditji Seva booking."
    )}`;

    return (
        <>
            <SubNavbar />
            <main className="mp-page cp-page">
                <div className="mp-container">
                <section className="mp-hero">
                    <span className="mp-eyebrow">
                        <i className="fas fa-life-ring" aria-hidden="true"></i>{" "}
                        {isHi ? "सहायता एवं शिकायत केंद्र" : "Help & Support Desk"}
                    </span>
                    <h1 className="mp-title">{isHi ? "सहायता, प्रश्न एवं शिकायत निवारण" : "Help, Support & Complaints"}</h1>
                    <p className="mp-subtitle">
                        {isHi
                            ? "बुकिंग स्थिति जानने, समय बदलने, रिफंड सहायता या किसी सेवा के बारे में शिकायत दर्ज करने के लिए नीचे दिए गए माध्यमों का उपयोग करें।"
                            : "Track your booking, ask about scheduling or refunds, or raise a formal complaint with our resolution desk."}
                    </p>
                </section>

                <section className="mp-grid mp-grid-3" aria-label={isHi ? "त्वरित सहायता लिंक" : "Quick help links"}>
                    <article className="mp-card">
                        <h3>
                            <i className="fas fa-route" aria-hidden="true"></i>{" "}
                            {isHi ? "बुकिंग ट्रैक करें" : "Track Booking"}
                        </h3>
                        <p style={{ color: "var(--text-secondary)", margin: "8px 0 14px" }}>
                            {isHi
                                ? "अपनी बुकिंग ID और फ़ोन के अंतिम 4 अंकों से लाइव स्थिति देखें।"
                                : "Check live status from Booking Requested to Service Completed using your reference ID."}
                        </p>
                        <Link href={withLang(lang, "/track-booking")} className="mp-btn">
                            {isHi ? "स्टेटस देखें" : "Track Now"}
                        </Link>
                    </article>

                    <article className="mp-card">
                        <h3>
                            <i className="fas fa-question-circle" aria-hidden="true"></i>{" "}
                            {isHi ? "सामान्य प्रश्न (FAQ)" : "Frequently Asked Questions"}
                        </h3>
                        <p style={{ color: "var(--text-secondary)", margin: "8px 0 14px" }}>
                            {isHi
                                ? "बुकिंग, सामग्री, प्रसाद, भुगतान और रद्दीकरण से जुड़े त्वरित उत्तर।"
                                : "Instant answers on booking flow, samagri, temple prasad, payments, and cancellations."}
                        </p>
                        <Link href={withLang(lang, "/faq")} className="mp-btn-ghost">
                            {isHi ? "FAQ पढ़ें" : "Browse FAQs"}
                        </Link>
                    </article>

                    <article className="mp-card">
                        <h3>
                            <i className="fab fa-whatsapp" aria-hidden="true"></i>{" "}
                            {isHi ? "त्वरित WhatsApp सहायता" : "Urgent WhatsApp Help"}
                        </h3>
                        <p style={{ color: "var(--text-secondary)", margin: "8px 0 14px" }}>
                            {isHi
                                ? `कॉल करें: ${config.phone_display} या WhatsApp पर सीधे जुड़ें।`
                                : `Call ${config.phone_display} or message us directly on WhatsApp.`}
                        </p>
                        <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="mp-btn-ghost">
                            <i className="fab fa-whatsapp" aria-hidden="true"></i>{" "}
                            {isHi ? "चैट शुरू करें" : "Open WhatsApp"}
                        </a>
                    </article>
                </section>

                <section style={{ marginTop: 28 }}>
                    <SupportForm
                        topic="support"
                        allowComplaintToggle
                        heading={isHi ? "टिकट या शिकायत दर्ज करें" : "Raise a Support Ticket or Complaint"}
                        subtitle={
                            isHi
                                ? "सहायता या शिकायत विकल्प चुनें और विवरण लिखें। यदि यह किसी बुकिंग से जुड़ा है तो कृपया बुकिंग संदर्भ ID अवश्य जोड़ें।"
                                : "Choose Help & Support or Complaint below. Include your booking reference ID for faster resolution."
                        }
                    />
                </section>

                <section className="mp-card" style={{ marginTop: 24 }}>
                    <h2 style={{ fontSize: "1.1rem", marginBottom: 10 }}>
                        {isHi ? "शिकायत निवारण समय-सीमा" : "Resolution Timeline"}
                    </h2>
                    <ul style={{ paddingLeft: 20, lineHeight: 1.8, color: "var(--text-secondary)" }}>
                        <li>
                            {isHi
                                ? "स्वीकृति: सामान्यतः 4–6 कार्य घंटों के भीतर संदर्भ संख्या के साथ।"
                                : "Acknowledgement: typically within 4–6 business hours with a reference ID."}
                        </li>
                        <li>
                            {isHi
                                ? "जाँच व सेवा प्रदाता समन्वय: 24–48 घंटों के भीतर।"
                                : "Investigation & provider coordination: within 24–48 hours."}
                        </li>
                        <li>
                            {isHi
                                ? "रिफंड मामलों का निपटान हमारी रिफंड नीति के अनुसार किया जाता है।"
                                : "Refund resolutions follow our published Refund & Cancellation Policy."}
                        </li>
                    </ul>
                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 14 }}>
                        <Link href={withLang(lang, "/refund-policy")} className="mp-btn-ghost">
                            {isHi ? "रिफंड नीति" : "Refund Policy"}
                        </Link>
                        <Link href={withLang(lang, "/shipping-policy")} className="mp-btn-ghost">
                            {isHi ? "शिपिंग नीति" : "Shipping Policy"}
                        </Link>
                        <Link href={withLang(lang, "/privacy")} className="mp-btn-ghost">
                            {isHi ? "गोपनीयता नीति" : "Privacy Policy"}
                        </Link>
                    </div>
                </section>
                </div>
            </main>
        </>
    );
}
