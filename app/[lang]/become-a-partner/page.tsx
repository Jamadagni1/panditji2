import type { Metadata } from "next";
import Link from "next/link";
import SubNavbar from "@/components/SubNavbar";
import { DEFAULT_LANG, isLang, withLang } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/i18n/metadata";
import "../marketplace.css";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata(
        (await params).lang,
        "/become-a-partner",
        "Become a Partner | Panditji Seva",
        "Join Panditji Seva as a verified Pandit, Astrologer, Temple, Yoga Trainer, Religious Teacher, or Puja Product Seller."
    );
}

const PARTNER_ROLES = [
    {
        icon: "fas fa-praying-hands",
        title: "Pandit / Purohit",
        titleHi: "पंडित / पुरोहित",
        desc: "Perform Griha Pravesh, Satyanarayan Katha, Rudrabhishek, Sanskar, and festive rituals across verified cities.",
        href: "/pandit-register"
    },
    {
        icon: "fas fa-star-and-crescent",
        title: "Vedic Astrologer",
        titleHi: "वैदिक ज्योतिषी",
        desc: "Offer confidential Kundli analysis, Marriage Matching, Vastu advice, and Muhurta consultation online or by call."
    },
    {
        icon: "fas fa-gopuram",
        title: "Temple & Trust",
        titleHi: "मंदिर एवं ट्रस्ट",
        desc: "Enable devotees nationwide to book authentic Sankalp Pujas, Abhishek, Aarti, and Temple Prasad delivery."
    },
    {
        icon: "fas fa-spa",
        title: "Yoga & Wellness Trainer",
        titleHi: "योग एवं ध्यान प्रशिक्षक",
        desc: "Guide learners in traditional Yoga, Pranayama, Meditation, and holistic Sanatana lifestyle sessions."
    },
    {
        icon: "fas fa-book-open",
        title: "Religious Teacher / Acharya",
        titleHi: "धार्मिक शिक्षक / आचार्य",
        desc: "Teach Sanskrit, Bhagavad Gita, Vedic chanting, Puranas, and Shastra courses to curious devotees online."
    },
    {
        icon: "fas fa-box-open",
        title: "Puja Product Seller",
        titleHi: "पूजा सामग्री विक्रेता",
        desc: "Supply authentic Puja Samagri kits, idols, incense, Rudraksha, books, and sacred essentials across India."
    }
];

const VERIFICATION_CHECKLIST = [
    "Valid Government Photo ID (Aadhaar / PAN / Passport) for identity verification",
    "Verified Indian mobile number and email address for OTP and booking alerts",
    "Relevant qualification, lineage, temple authorization, or business proof (experience certificate, GST/Udyam where applicable)",
    "Service category, languages spoken, years of experience, and active service cities/areas",
    "Clear bank account details (account holder name, IFSC, account number) for transparent payouts",
    "Agreement to Panditji Seva conduct, punctuality, pricing transparency, and customer privacy standards"
];

export default async function BecomeAPartnerPage({ params }: { params: Promise<{ lang: string }> }) {
    const rawLang = (await params).lang;
    const lang = isLang(rawLang) ? rawLang : DEFAULT_LANG;
    const isHi = lang === "hi";

    return (
        <>
            <SubNavbar />
            <main className="mp-page">
                <div className="mp-container">
                <section className="mp-hero">
                    <span className="mp-eyebrow">
                        <i className="fas fa-handshake" aria-hidden="true"></i>{" "}
                        {isHi ? "पार्टनर बनें" : "Partner Program"}
                    </span>
                    <h1 className="mp-title">
                        {isHi
                            ? "सत्यापित सेवा प्रदाता के रूप में Panditji Seva से जुड़ें"
                            : "Grow Your Spiritual Practice with Panditji Seva"}
                    </h1>
                    <p className="mp-subtitle">
                        {isHi
                            ? "भारत भर के श्रद्धालुओं तक अपनी सेवाएँ पहुँचाएँ। विश्वास और गुणवत्ता सुनिश्चित करने के लिए हर पार्टनर को Admin Approval के बाद ही लाइव किया जाता है।"
                            : "Connect with devotees across India through a trusted Sanatana marketplace. Every service provider is verified and approved by our admin team before going live."}
                    </p>
                    <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center", marginTop: 18 }}>
                        <Link href={withLang(lang, "/vendor")} className="mp-btn">
                            <i className="fas fa-user-plus" aria-hidden="true"></i>{" "}
                            {isHi ? "पार्टनर रजिस्ट्रेशन शुरू करें" : "Apply as a Partner"}
                        </Link>
                        <Link href={withLang(lang, "/vendor/dashboard")} className="mp-btn-ghost">
                            <i className="fas fa-tachometer-alt" aria-hidden="true"></i>{" "}
                            {isHi ? "मौजूदा पार्टनर डैशबोर्ड" : "Existing Partner Login"}
                        </Link>
                    </div>
                </section>

                <section aria-labelledby="roles-heading">
                    <h2 id="roles-heading" style={{ marginBottom: 14 }}>
                        {isHi ? "कौन जुड़ सकता है?" : "Who Can Join"}
                    </h2>
                    <div className="mp-grid mp-grid-3">
                        {PARTNER_ROLES.map((role) => (
                            <article key={role.title} className="mp-card">
                                <div className="mp-badge" style={{ marginBottom: 10 }}>
                                    <i className={role.icon} aria-hidden="true"></i>{" "}
                                    {isHi ? role.titleHi : role.title}
                                </div>
                                <p style={{ color: "var(--text-secondary)", lineHeight: 1.65 }}>{role.desc}</p>
                                {role.href && (
                                    <Link href={withLang(lang, role.href)} className="mp-btn-ghost" style={{ marginTop: 10 }}>
                                        <i className="fas fa-user-plus" aria-hidden="true"></i>{" "}
                                        {isHi ? "पंडित के रूप में पंजीकरण करें" : "Register as a Pandit"}
                                    </Link>
                                )}
                            </article>
                        ))}
                    </div>
                </section>

                <section className="mp-card" style={{ marginTop: 28 }} aria-labelledby="verification-heading">
                    <h2 id="verification-heading" style={{ marginBottom: 8 }}>
                        <i className="fas fa-shield-alt" aria-hidden="true"></i>{" "}
                        {isHi ? "सत्यापन आवश्यकताएँ (KYC Checklist)" : "Verification Requirements"}
                    </h2>
                    <p style={{ color: "var(--text-secondary)", marginBottom: 14 }}>
                        {isHi
                            ? "रजिस्ट्रेशन के समय कृपया निम्न जानकारी तैयार रखें ताकि आपका अनुमोदन शीघ्र हो सके:"
                            : "Keep the following details handy during registration for faster verification:"}
                    </p>
                    <ul style={{ paddingLeft: 20, lineHeight: 1.85, color: "var(--text-secondary)" }}>
                        {VERIFICATION_CHECKLIST.map((item) => (
                            <li key={item}>{item}</li>
                        ))}
                    </ul>
                </section>

                <section className="mp-card" style={{ marginTop: 24 }} aria-labelledby="steps-heading">
                    <h2 id="steps-heading" style={{ marginBottom: 12 }}>
                        {isHi ? "ऑनबोर्डिंग प्रक्रिया" : "How Onboarding Works"}
                    </h2>
                    <ol className="mp-stepper">
                        <li className="mp-step">
                            <span className="mp-step-num">1</span>
                            <span className="mp-step-title">{isHi ? "आवेदन जमा करें" : "Submit Application"}</span>
                            <span className="mp-step-desc">
                                {isHi ? "प्रोफ़ाइल, सेवा क्षेत्र व अनुभव विवरण भरें।" : "Complete your profile, category, languages, and service area."}
                            </span>
                        </li>
                        <li className="mp-step">
                            <span className="mp-step-num">2</span>
                            <span className="mp-step-title">{isHi ? "दस्तावेज़ सत्यापन" : "Admin Verification"}</span>
                            <span className="mp-step-desc">
                                {isHi ? "हमारी टीम KYC और प्रमाण-पत्रों की जाँच करती है।" : "Our team reviews your identity, credentials, and bank details."}
                            </span>
                        </li>
                        <li className="mp-step">
                            <span className="mp-step-num">3</span>
                            <span className="mp-step-title">{isHi ? "अनुमोदन व लाइव लिस्टिंग" : "Approval & Go Live"}</span>
                            <span className="mp-step-desc">
                                {isHi ? "सत्यापित प्रोफ़ाइल वेबसाइट पर लाइव हो जाती है।" : "Approved partners appear on the marketplace and receive bookings."}
                            </span>
                        </li>
                        <li className="mp-step">
                            <span className="mp-step-num">4</span>
                            <span className="mp-step-title">{isHi ? "बुकिंग व भुगतान" : "Serve & Receive Payouts"}</span>
                            <span className="mp-step-desc">
                                {isHi ? "डैशबोर्ड से बुकिंग स्वीकार करें व कमाई ट्रैक करें।" : "Manage requests and track transparent commission payouts in your dashboard."}
                            </span>
                        </li>
                    </ol>

                    <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 20 }}>
                        <Link href={withLang(lang, "/vendor")} className="mp-btn">
                            {isHi ? "अभी आवेदन करें" : "Register as a Partner"}
                        </Link>
                        <Link href={withLang(lang, "/contact")} className="mp-btn-ghost">
                            {isHi ? "ऑनबोर्डिंग सहायता" : "Talk to Partner Team"}
                        </Link>
                    </div>
                </section>
                </div>
            </main>
        </>
    );
}
