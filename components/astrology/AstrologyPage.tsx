"use client";
import { ChangeEvent, CSSProperties, useMemo, useState } from "react";
import Link from "next/link";
import SubNavbar from "@/components/SubNavbar";
import Reveal from "@/components/Reveal";
import {
    ASTROLOGERS,
    ASTROLOGER_FILTERS,
    ASTRO_MEDIUMS,
    ASTRO_TOPICS,
    AstrologerFilter,
    AstroQueryForm,
    EMPTY_ASTRO_FORM,
    buildAstrologerBookingMessage,
    buildAstroQueryMessage,
    whatsappLink
} from "@/lib/astrology-data";

const sectionTitleStyle: CSSProperties = {
    color: "white",
    marginBottom: "1.2rem",
    fontSize: "1.9rem",
    borderLeft: "4px solid var(--gold)",
    paddingLeft: "15px"
};

const goldLabelStyle: CSSProperties = { color: "#FDCB6E", fontWeight: 600 };
const mutedStyle: CSSProperties = { color: "#cbd5e1" };

export default function AstrologyPage() {
    const [filter, setFilter] = useState<AstrologerFilter>("all");
    const [form, setForm] = useState<AstroQueryForm>(EMPTY_ASTRO_FORM);

    const astrologers = useMemo(
        () => ASTROLOGERS.filter((a) => filter === "all" || a.cat === filter),
        [filter]
    );

    const setField =
        (key: keyof AstroQueryForm) =>
        (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
            setForm((prev) => ({ ...prev, [key]: e.target.value }));

    return (
        <div className="astro-page">
            <SubNavbar>
                <li><Link className="nav-link" href="/horoscope"><i className="fas fa-star"></i> राशिफल व 2027</Link></li>
                <li><Link className="nav-link" href="/panchang"><i className="fas fa-calendar-alt"></i> पंचांग</Link></li>
                <li><Link className="nav-link" href="/"><i className="fas fa-arrow-left"></i> होम वापस जाएं</Link></li>
            </SubNavbar>

            <Reveal />

            {/* HERO & HIGHLIGHTS */}
            <section className="section" style={{ paddingTop: "145px", paddingBottom: "40px" }}>
                <div className="container">
                    <div className="section-header">
                        <h1 className="section-title">
                            वैदिक <span style={{ color: "var(--accent, #ff6b35)" }}>ज्योतिष परामर्श</span>
                        </h1>
                        <p className="section-subtitle">
                            जन्म कुंडली, विवाह व गुण मिलान, करियर दिशा, मुहूर्त और वास्तु — अनुभवी आचार्यों व ज्योतिषियों से स्पष्ट, व्यावहारिक और भय-मुक्त मार्गदर्शन।
                        </p>

                        <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", justifyContent: "center", marginTop: "1.5rem" }}>
                            <a href="#astroBookingFormSection" className="book-btn shimmer" style={{ textDecoration: "none", padding: "0.95rem 2rem" }}>
                                <i className="fab fa-whatsapp"></i> जन्म विवरण भेजकर परामर्श लें
                            </a>
                            <a href="#astrologersSection" className="tool-tab" style={{ textDecoration: "none", padding: "0.95rem 1.8rem" }}>
                                <i className="fas fa-user-tie"></i> विशेषज्ञ देखें
                            </a>
                        </div>
                    </div>

                    <div className="astro-highlights">
                        <div className="astro-highlight-card">
                            <i className="fas fa-scroll"></i>
                            <h3>संपूर्ण कुंडली विश्लेषण</h3>
                            <p>लग्न, ग्रह स्थिति, दशा व गोचर का स्पष्ट अध्ययन</p>
                        </div>
                        <div className="astro-highlight-card">
                            <i className="fas fa-shield-heart"></i>
                            <h3>भय-मुक्त मार्गदर्शन</h3>
                            <p>अंधविश्वास के बजाय विवेक व सात्विक उपाय</p>
                        </div>
                        <div className="astro-highlight-card">
                            <i className="fas fa-video"></i>
                            <h3>कॉल / वीडियो / चैट</h3>
                            <p>आपकी सुविधा के अनुसार सीधा संवाद</p>
                        </div>
                        <div className="astro-highlight-card">
                            <i className="fas fa-lock"></i>
                            <h3>पूर्ण गोपनीयता</h3>
                            <p>आपके जन्म विवरण व प्रश्न पूर्णतः गोपनीय</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* CONSULTATION TOPICS */}
            <section className="section" style={{ paddingTop: "15px", paddingBottom: "35px" }}>
                <div className="container">
                    <h2 style={{ ...sectionTitleStyle, marginBottom: "0.6rem", fontSize: "1.9rem", paddingLeft: "15px" }}>प्रमुख परामर्श विषय</h2>
                    <p style={mutedStyle}>जीवन के विभिन्न चरणों में स्पष्ट निर्णय के लिए परामर्श क्षेत्र चुनें:</p>

                    <div className="astro-services-grid">
                        <div className="astro-topic-card">
                            <h4><i className="fas fa-chart-pie"></i> जन्म कुंडली एवं दशा विचार</h4>
                            <p>जन्म लग्न, ग्रहों के बलाबल, वर्तमान दशा-अंतर्दशा और आगामी समय की व्यावहारिक रूपरेखा।</p>
                        </div>
                        <div className="astro-topic-card">
                            <h4><i className="fas fa-ring"></i> विवाह एवं कुंडली मिलान</h4>
                            <p>गुण मिलान के साथ-साथ स्वभाव, पारिवारिक तालमेल, मांगलिक/दोष स्थिति का संतुलित आकलन।</p>
                        </div>
                        <div className="astro-topic-card">
                            <h4><i className="fas fa-briefcase"></i> करियर, शिक्षा एवं व्यवसाय</h4>
                            <p>सही विषय/क्षेत्र चयन, नौकरी या व्यवसाय परिवर्तन, साझेदारी और अनुकूल समय का मार्गदर्शन।</p>
                        </div>
                        <div className="astro-topic-card">
                            <h4><i className="fas fa-compass"></i> वास्तु एवं गृह मार्गदर्शन</h4>
                            <p>घर, कार्यालय या नए भवन में दिशा, ऊर्जा संतुलन और बिना तोड़फोड़ के सरल वास्तु सुझाव।</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* ASTROLOGERS SECTION */}
            <section id="astrologersSection" className="section" style={{ paddingTop: "20px" }}>
                <div className="container">
                    <h2 style={sectionTitleStyle}>हमारे अनुभवी ज्योतिषी एवं परामर्शदाता</h2>