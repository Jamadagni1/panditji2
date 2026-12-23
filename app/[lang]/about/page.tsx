import type { Metadata } from "next";
import Link from "@/components/LocalLink";
import SubNavbar from "@/components/SubNavbar";
import { pageMetadata } from "@/lib/i18n/metadata";
import "../marketplace.css";
import "../content-pages.css";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata(
        (await params).lang,
        "/about",
        "About Us | Panditji Seva — Sanatan Dharma Services Marketplace",
        "Learn about Panditji Seva: verified Vedic pandits, online temple puja, astrology, puja samagri, pilgrimage, and religious services built on trust and transparency."
    );
}

const SERVICE_PILLARS = [
    {
        icon: "fas fa-praying-hands",
        title: "Pandit Booking",
        desc: "Verified Vedic acharyas for Griha Pravesh, Satyanarayan Katha, Rudrabhishek, Vastu Shanti, and life sanskars at your home.",
        href: "/pandit-booking"
    },
    {
        icon: "fas fa-gopuram",
        title: "Online & Temple Puja",
        desc: "Personalized sankalp pujas performed at revered temples across India with optional prasad delivery to your doorstep.",
        href: "/online-puja"
    },
    {
        icon: "fas fa-star-and-crescent",
        title: "Astrology & Kundli Matching",
        desc: "Janam Patri analysis, marriage guna milan, muhurat guidance, and private consultations with experienced Jyotish experts.",
        href: "/kundli-matching"
    },
    {
        icon: "fas fa-box-open",
        title: "Puja Samagri",
        desc: "Authentic, ritual-ready puja kits, sacred herbs, brass essentials, and havan materials curated for completeness.",
        href: "/samagri"
    },
    {
        icon: "fas fa-music",
        title: "Religious Katha & Events",
        desc: "Organize Ramkatha, Shrimad Bhagwat, Sundarkand Path, Shiv Puran, satsangs, and community festival celebrations.",
        href: "/events"
    },
    {
        icon: "fas fa-route",
        title: "Pilgrimage & Yatra",
        desc: "Guided darshan and spiritual travel packages covering Kashi, Ayodhya, Ujjain, Somnath, Haridwar, and sacred circuits.",
        href: "/pilgrimage"
    }
];

const TRUST_POINTS = [
    {
        icon: "fas fa-user-check",
        title: "Admin-Verified Service Providers",
        desc: "Every pandit, astrologer, temple partner, teacher, and seller undergoes manual review before appearing live on the platform."
    },
    {
        icon: "fas fa-file-invoice-dollar",
        title: "Transparent Pricing & Inclusions",
        desc: "Every service listing clearly states what is included, what is excluded, samagri responsibility, duration, and cancellation terms."
    },
    {
        icon: "fas fa-shield-alt",
        title: "Data & Kundli Privacy",
        desc: "Personal contact details and birth-chart information are kept strictly private and used only with your permission to fulfill your booking."
    },
    {
        icon: "fas fa-headset",
        title: "Dedicated Tracking & Support",
        desc: "Follow every booking across clear stages from request to completion, with direct WhatsApp and support ticket assistance."
    }
];

export default async function AboutPage({ params }: { params: Promise<{ lang: string }> }) {
    const { lang } = await params;
    const isHi = lang === "hi";

    return (
        <main className="mp-page cp-page">
            <SubNavbar>
                <li><Link className="nav-link" href="/categories">{isHi ? "श्रेणियाँ" : "Categories"}</Link></li>
                <li><Link className="nav-link" href="/services">{isHi ? "सेवाएं" : "Services"}</Link></li>
                <li><Link className="nav-link" href="/contact">{isHi ? "संपर्क" : "Contact"}</Link></li>
                <li><Link className="nav-link" href="/">{isHi ? "होम" : "Home"}</Link></li>
            </SubNavbar>

            <div className="mp-container">
                <nav className="mp-breadcrumbs" aria-label="Breadcrumb">
                    <Link href="/">{isHi ? "होम" : "Home"}</Link>
                    <span aria-hidden="true">/</span>
                    <span className="mp-crumb-current">{isHi ? "हमारे बारे में" : "About Us"}</span>
                </nav>

                <header className="mp-hero">
                    <span className="mp-eyebrow">
                        <i className="fas fa-om" aria-hidden="true" />
                        {isHi ? "विश्वसनीय सनातन मार्केटप्लेस" : "Trusted Sanatan Marketplace"}
                    </span>
                    <h1 className="mp-title">
                        {isHi ? "परंपरा और विश्वास का आधुनिक संगम" : "Connecting Devotees With Authentic Vedic Services"}
                    </h1>
                    <p className="mp-subtitle">
                        {isHi
                            ? "Panditji Seva एक संगठित, पारदर्शी डिजिटल मंच है जहाँ श्रद्धालु सत्यापित पंडित, ऑनलाइन मंदिर पूजा, ज्योतिष परामर्श, शुद्ध पूजा सामग्री, धार्मिक आयोजन और तीर्थ यात्रा एक ही स्थान पर बुक कर सकते हैं।"
                            : "Panditji Seva is a structured, transparent digital platform bringing verified pandits, online temple pujas, astrology consultations, authentic puja samagri, religious events, and pilgrimage services together in one place."}
                    </p>
                    <div className="mp-hero-actions">
                        <Link href="/services" className="mp-btn">
                            <i className="fas fa-compass" aria-hidden="true" />
                            {isHi ? "सेवाएं देखें" : "Explore Services"}
                        </Link>
                        <Link href="/become-a-partner" className="mp-btn-ghost">
                            <i className="fas fa-handshake" aria-hidden="true" />
                            {isHi ? "पार्टनर बनें" : "Become a Partner"}
                        </Link>
                    </div>
                </header>

                {/* Company Introduction & Purpose */}
                <section className="mp-section">
                    <div className="mp-split mp-split-even">
                        <article className="mp-card mp-card-lg">
                            <div className="mp-card-icon" aria-hidden="true">
                                <i className="fas fa-landmark" />
                            </div>
                            <h2 className="mp-section-title">{isHi ? "हमारा परिचय" : "Who We Are"}</h2>
                            <p className="mp-card-desc">
                                {isHi
                                    ? "अक्सर सही और अनुभवी पंडितजी खोजना, पूजा सामग्री की पूरी व्यवस्था करना या दूर के मंदिरों में भरोसेमंद तरीके से पूजा करवाना कठिन होता है। Panditji Seva इसी चुनौती को सरल और भरोसेमंद बनाने के लिए बनाया गया है।"
                                    : "Finding an experienced, authentic Vedic pandit, arranging complete puja samagri, or scheduling a trusted sankalp puja at a distant temple is often fragmented and uncertain. Panditji Seva was created to make every sacred ritual effortless, well-organized, and trustworthy."}
                            </p>
                            <p className="mp-card-desc">
                                {isHi
                                    ? "हम भारत के प्रमुख शहरों और पवित्र तीर्थ स्थलों पर श्रद्धालुओं और योग्य सेवा प्रदाताओं के बीच एक सुरक्षित सेतु का काम करते हैं।"
                                    : "We serve as a dependable bridge between devotees across India and qualified spiritual service providers rooted in traditional knowledge."}
                            </p>
                        </article>

                        <article className="mp-card mp-card-lg mp-card-featured">
                            <div className="mp-card-icon" aria-hidden="true">
                                <i className="fas fa-dharmachakra" />
                            </div>
                            <h2 className="mp-section-title">{isHi ? "मंच का उद्देश्य" : "Our Platform Purpose"}</h2>
                            <p className="mp-card-desc">
                                {isHi
                                    ? "हर परिवार को शुद्ध, विधि-सम्मत और समय पर धार्मिक सेवाएं उपलब्ध कराना — साथ ही योग्य पंडितों, आचार्यों, मंदिरों और पारंपरिक विक्रेताओं को सम्मानजनक डिजिटल पहचान देना।"
                                    : "To make authentic, properly guided Sanatan rituals accessible to every household — while empowering independent pandits, acharyas, temples, and sacred-goods sellers with dignified digital reach."}
                            </p>
                            <div className="mp-chips">
                                <span className="mp-chip"><i className="fas fa-check" aria-hidden="true" /> Upfront Pricing</span>
                                <span className="mp-chip"><i className="fas fa-check" aria-hidden="true" /> Clear Inclusions</span>
                                <span className="mp-chip"><i className="fas fa-check" aria-hidden="true" /> Verified Providers</span>
                                <span className="mp-chip"><i className="fas fa-check" aria-hidden="true" /> Mobile-First Tracking</span>
                            </div>
                        </article>
                    </div>
                </section>

                {/* Mission & Vision */}
                <section className="mp-section">
                    <div className="mp-grid-2">
                        <article className="mp-card mp-card-lg">
                            <span className="mp-badge mp-badge-gold">
                                <i className="fas fa-bullseye" aria-hidden="true" /> {isHi ? "हमारा मिशन" : "Our Mission"}
                            </span>
                            <h2 className="mp-card-title">
                                {isHi
                                    ? "हर घर तक प्रामाणिक और सुगम धार्मिक सेवाएं"
                                    : "Make Authentic Spiritual Services Accessible & Transparent"}
                            </h2>
                            <p className="mp-card-desc">
                                {isHi
                                    ? "स्पष्ट मूल्य, निर्धारित समय, सत्यापित विद्वान और पारदर्शी बुकिंग प्रक्रिया के माध्यम से हर पूजा, अनुष्ठान और परामर्श को चिंतामुक्त बनाना।"
                                    : "Eliminate guesswork from booking rituals, consultations, and religious travel by combining verified expertise with clear deliverables, transparent charges, and dependable scheduling."}
                            </p>
                        </article>

                        <article className="mp-card mp-card-lg">
                            <span className="mp-badge mp-badge-accent">
                                <i className="fas fa-eye" aria-hidden="true" /> {isHi ? "हमारा विज़न" : "Our Vision"}
                            </span>
                            <h2 className="mp-card-title">
                                {isHi
                                    ? "भारत का सबसे विश्वसनीय सनातन सेवा मंच बनना"
                                    : "Become India's Most Trusted Sanatan Dharma Marketplace"}
                            </h2>
                            <p className="mp-card-desc">
                                {isHi
                                    ? "एक ऐसा दीर्घकालिक पारिस्थितिकी तंत्र बनाना जहाँ प्राचीन वैदिक ज्ञान, मंदिर परंपराएं और आधुनिक तकनीक साथ मिलकर विश्व भर के श्रद्धालुओं की सेवा करें।"
                                    : "Build a lasting ecosystem where timeless Vedic traditions, sacred temples, and modern technology work harmoniously to serve devotees in India and worldwide."}
                            </p>
                        </article>
                    </div>
                </section>

                {/* Services Overview */}
                <section className="mp-section">
                    <div className="mp-section-head">
                        <div>
                            <h2 className="mp-section-title">{isHi ? "हमारी प्रमुख सेवाएं" : "Our Services"}</h2>
                            <p className="mp-section-sub">
                                {isHi
                                    ? "घरेलू पूजा से लेकर ऑनलाइन मंदिर अनुष्ठान, ज्योतिष और तीर्थ यात्रा तक।"
                                    : "Comprehensive offerings spanning home rituals, temple pujas, consultations, samagri, and sacred journeys."}
                            </p>
                        </div>
                        <Link href="/categories" className="mp-btn-ghost mp-btn-sm">
                            {isHi ? "सभी 10 श्रेणियाँ देखें" : "View All 10 Categories"}
                        </Link>
                    </div>

                    <div className="mp-grid">
                        {SERVICE_PILLARS.map((item) => (
                            <Link key={item.href} href={item.href} className="mp-card mp-card-interactive mp-card-link">
                                <div className="mp-card-icon" aria-hidden="true">
                                    <i className={item.icon} />
                                </div>
                                <h3 className="mp-card-title">{item.title}</h3>
                                <p className="mp-card-desc">{item.desc}</p>
                                <span className="mp-card-meta">
                                    <span>
                                        {isHi ? "आगे देखें" : "Explore"} <i className="fas fa-arrow-right" aria-hidden="true" />
                                    </span>
                                </span>
                            </Link>
                        ))}
                    </div>
                </section>

                {/* Trust & Transparency */}
                <section className="mp-section">
                    <div className="mp-section-head">
                        <div>
                            <h2 className="mp-section-title">{isHi ? "विश्वास और पारदर्शिता" : "Trust & Transparency"}</h2>
                            <p className="mp-section-sub">
                                {isHi
                                    ? "हर बुकिंग में स्पष्ट नियम, गोपनीयता सुरक्षा और सीधी सहायता।"
                                    : "Built with clear policies, manual provider screening, and honest communication at every step."}
                            </p>
                        </div>
                        <div className="mp-inline-actions">
                            <Link href="/privacy" className="mp-btn-ghost mp-btn-sm">Privacy Policy</Link>
                            <Link href="/refund-policy" className="mp-btn-ghost mp-btn-sm">Refund Policy</Link>
                        </div>
                    </div>

                    <div className="mp-grid-2">
                        {TRUST_POINTS.map((point) => (
                            <div key={point.title} className="mp-card">
                                <div className="mp-card-head">
                                    <div className="mp-card-icon" aria-hidden="true">
                                        <i className={point.icon} />
                                    </div>
                                    <h3 className="mp-card-title" style={{ flex: 1 }}>{point.title}</h3>
                                </div>
                                <p className="mp-card-desc">{point.desc}</p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Callout */}
                <section className="mp-section">
                    <div className="mp-callout">
                        <div>
                            <h2 className="mp-section-title" style={{ marginBottom: "0.35rem" }}>
                                {isHi ? "क्या आप कोई सेवा प्रदाता या मंदिर प्रतिनिधि हैं?" : "Are You a Pandit, Astrologer, Temple, or Seller?"}
                            </h2>
                            <p className="mp-section-sub" style={{ marginTop: 0 }}>
                                {isHi
                                    ? "सत्यापन के बाद Panditji Seva से जुड़ें और पूरे देश के श्रद्धालुओं तक पहुँचें।"
                                    : "Join Panditji Seva after admin verification and connect with devotees seeking genuine services."}
                            </p>
                        </div>
                        <div className="mp-inline-actions">
                            <Link href="/vendor" className="mp-btn">
                                <i className="fas fa-user-plus" aria-hidden="true" />
                                {isHi ? "पार्टनर पंजीकरण" : "Register as Partner"}
                            </Link>
                            <Link href="/support" className="mp-btn-ghost">
                                <i className="fas fa-life-ring" aria-hidden="true" />
                                {isHi ? "सहायता केंद्र" : "Help & Support"}
                            </Link>
                        </div>
                    </div>
                </section>
            </div>
        </main>
    );
}
