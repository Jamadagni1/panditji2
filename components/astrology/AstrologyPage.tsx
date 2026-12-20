"use client";
import { ChangeEvent, CSSProperties, useMemo, useState } from "react";
import Link from "@/components/LocalLink";
import SubNavbar from "@/components/SubNavbar";
import Reveal from "@/components/Reveal";
import { useLang } from "@/lib/lang";
import {
    Astrologer,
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
    color: "var(--maroon)",
    marginBottom: "1.2rem",
    fontSize: "1.9rem",
    borderInlineStart: "4px solid var(--primary)",
    paddingInlineStart: "15px"
};

const goldLabelStyle: CSSProperties = { color: "var(--text)", fontWeight: 600 };
const mutedStyle: CSSProperties = { color: "var(--muted)" };

export default function AstrologyPage({ items }: { items: Astrologer[] }) {
    const { lang, tr } = useLang();
    const [filter, setFilter] = useState<AstrologerFilter>("all");
    const [form, setForm] = useState<AstroQueryForm>(EMPTY_ASTRO_FORM);

    const astrologers = useMemo(
        () => items.filter((a) => filter === "all" || a.cat === filter),
        [items, filter]
    );

    const setField =
        (key: keyof AstroQueryForm) =>
        (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
            setForm((prev) => ({ ...prev, [key]: e.target.value }));

    return (
        <div className="astro-page">
            <SubNavbar>
                <li><Link className="nav-link" href="/horoscope"><i className="fas fa-star"></i> {tr("राशिफल व 2027")}</Link></li>
                <li><Link className="nav-link" href="/panchang"><i className="fas fa-calendar-alt"></i> {tr("पंचांग")}</Link></li>
                <li><Link className="nav-link" href="/"><i className="fas fa-arrow-left"></i> {tr("होम वापस जाएं")}</Link></li>
            </SubNavbar>

            <Reveal />

            {/* HERO & HIGHLIGHTS */}
            <section className="section" style={{ paddingTop: "calc(var(--nav-h) + 32px)", paddingBottom: "40px" }}>
                <div className="container">
                    <div className="section-header">
                        <h1 className="section-title">
                            {tr("वैदिक")} <span style={{ color: "var(--primary)" }}>{tr("ज्योतिष परामर्श")}</span>
                        </h1>
                        <p className="section-subtitle">
                            {tr("जन्म कुंडली, विवाह व गुण मिलान, करियर दिशा, मुहूर्त और वास्तु — अनुभवी आचार्यों व ज्योतिषियों से स्पष्ट, व्यावहारिक और भय-मुक्त मार्गदर्शन।")}
                        </p>

                        <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", justifyContent: "center", marginTop: "1.5rem" }}>
                            <a href="#astroBookingFormSection" className="book-btn" style={{ textDecoration: "none", padding: "0.95rem 2rem" }}>
                                <i className="fab fa-whatsapp"></i> {tr("जन्म विवरण भेजकर परामर्श लें")}
                            </a>
                            <a href="#astrologersSection" className="tool-tab" style={{ textDecoration: "none", padding: "0.95rem 1.8rem" }}>
                                <i className="fas fa-user-tie"></i> {tr("विशेषज्ञ देखें")}
                            </a>
                        </div>
                    </div>

                    <div className="astro-highlights">
                        <div className="astro-highlight-card">
                            <i className="fas fa-scroll"></i>
                            <h3>{tr("संपूर्ण कुंडली विश्लेषण")}</h3>
                            <p>{tr("लग्न, ग्रह स्थिति, दशा व गोचर का स्पष्ट अध्ययन")}</p>
                        </div>
                        <div className="astro-highlight-card">
                            <i className="fas fa-shield-heart"></i>
                            <h3>{tr("भय-मुक्त मार्गदर्शन")}</h3>
                            <p>{tr("अंधविश्वास के बजाय विवेक व सात्विक उपाय")}</p>
                        </div>
                        <div className="astro-highlight-card">
                            <i className="fas fa-video"></i>
                            <h3>{tr("कॉल / वीडियो / चैट")}</h3>
                            <p>{tr("आपकी सुविधा के अनुसार सीधा संवाद")}</p>
                        </div>
                        <div className="astro-highlight-card">
                            <i className="fas fa-lock"></i>
                            <h3>{tr("पूर्ण गोपनीयता")}</h3>
                            <p>{tr("आपके जन्म विवरण व प्रश्न पूर्णतः गोपनीय")}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* CONSULTATION TOPICS */}
            <section className="section" style={{ paddingTop: "15px", paddingBottom: "35px" }}>
                <div className="container">
                    <h2 style={{ ...sectionTitleStyle, marginBottom: "0.6rem", fontSize: "1.9rem" }}>{tr("प्रमुख परामर्श विषय")}</h2>
                    <p style={mutedStyle}>{tr("जीवन के विभिन्न चरणों में स्पष्ट निर्णय के लिए परामर्श क्षेत्र चुनें:")}</p>

                    <div className="astro-services-grid">
                        <div className="astro-topic-card">
                            <h4><i className="fas fa-chart-pie"></i> {tr("जन्म कुंडली एवं दशा विचार")}</h4>
                            <p>{tr("जन्म लग्न, ग्रहों के बलाबल, वर्तमान दशा-अंतर्दशा और आगामी समय की व्यावहारिक रूपरेखा।")}</p>
                        </div>
                        <div className="astro-topic-card">
                            <h4><i className="fas fa-ring"></i> {tr("विवाह एवं कुंडली मिलान")}</h4>
                            <p>{tr("गुण मिलान के साथ-साथ स्वभाव, पारिवारिक तालमेल, मांगलिक/दोष स्थिति का संतुलित आकलन।")}</p>
                        </div>
                        <div className="astro-topic-card">
                            <h4><i className="fas fa-briefcase"></i> {tr("करियर, शिक्षा एवं व्यवसाय")}</h4>
                            <p>{tr("सही विषय/क्षेत्र चयन, नौकरी या व्यवसाय परिवर्तन, साझेदारी और अनुकूल समय का मार्गदर्शन।")}</p>
                        </div>
                        <div className="astro-topic-card">
                            <h4><i className="fas fa-compass"></i> {tr("वास्तु एवं गृह मार्गदर्शन")}</h4>
                            <p>{tr("घर, कार्यालय या नए भवन में दिशा, ऊर्जा संतुलन और बिना तोड़फोड़ के सरल वास्तु सुझाव।")}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* ASTROLOGERS SECTION */}
            <section id="astrologersSection" className="section" style={{ paddingTop: "20px" }}>
                <div className="container">
                    <h2 style={sectionTitleStyle}>{tr("हमारे अनुभवी ज्योतिषी एवं परामर्शदाता")}</h2>

                    <div className="astro-filter-bar">
                        {ASTROLOGER_FILTERS.map((f) => (
                            <button
                                key={f.key}
                                type="button"
                                className={`astro-filter-btn${filter === f.key ? " active" : ""}`}
                                aria-pressed={filter === f.key}
                                onClick={() => setFilter(f.key)}
                            >
                                {tr(f.label)}
                            </button>
                        ))}
                    </div>

                    <div className="pandits-grid">
                        {astrologers.map((person) => (
                            <div key={person.id} className="pandit-card">
                                <div className="pandit-avatar"><i className={person.avatar}></i></div>
                                <h3>{person.name}</h3>
                                <p style={{ color: "var(--gold)", marginBottom: "10px", fontWeight: 600 }}>{tr(person.role)}</p>
                                <p style={{ color: "var(--text-secondary)", lineHeight: 1.65 }}>{tr(person.exp)}</p>
                                <div className="service-price" style={{ fontSize: "1.7rem", margin: "15px 0" }}>{tr(person.fee)}</div>
                                <button
                                    type="button"
                                    className="book-btn"
                                    onClick={() =>
                                        window.open(
                                            whatsappLink(buildAstrologerBookingMessage(person, tr, lang)),
                                            "_blank"
                                        )
                                    }
                                >
                                    <i className="fab fa-whatsapp"></i> {tr("अभी बुक करें")}
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* DETAILED BIRTH DETAILS & CONSULTATION FORM */}
            <section id="astroBookingFormSection" className="section" style={{ paddingTop: "20px" }}>
                <div className="container">
                    <div className="astro-form-panel">
                        <h2 style={{ color: "var(--maroon)", fontSize: "1.9rem", marginBottom: "6px" }}>
                            <i className="fas fa-star-and-crescent" style={{ color: "var(--primary)" }}></i> {tr("अपना जन्म विवरण और प्रश्न भेजें")}
                        </h2>
                        <p style={mutedStyle}>
                            {tr("सटीक मार्गदर्शन के लिए अपनी जन्मतिथि, समय और स्थान भरें — विवरण सीधे WhatsApp पर तैयार हो जाएगा।")}
                        </p>

                        <div className="astro-form-grid">
                            <div>
                                <label htmlFor="astroName" style={goldLabelStyle}>{tr("आपका नाम")}</label>
                                <input
                                    id="astroName"
                                    type="text"
                                    className="astro-input"
                                    placeholder={tr("पूरा नाम लिखें")}
                                    value={form.name}
                                    onChange={setField("name")}
                                />
                            </div>
                            <div>
                                <label htmlFor="astroDob" style={goldLabelStyle}>{tr("जन्मतिथि (Date of Birth)")}</label>
                                <input id="astroDob" type="date" min="1900-01-01" max="2100-12-31" className="astro-input" value={form.dob} onChange={setField("dob")} />
                            </div>
                            <div>
                                <label htmlFor="astroTime" style={goldLabelStyle}>{tr("जन्म समय (अनुमानित भी चल सकता है)")}</label>
                                <input id="astroTime" type="time" className="astro-input" value={form.time} onChange={setField("time")} />
                            </div>
                            <div>
                                <label htmlFor="astroPlace" style={goldLabelStyle}>{tr("जन्म स्थान (शहर / जिला / राज्य)")}</label>
                                <input
                                    id="astroPlace"
                                    type="text"
                                    className="astro-input"
                                    placeholder={tr("जैसे: हैदराबाद, तेलंगाना")}
                                    value={form.place}
                                    onChange={setField("place")}
                                />
                            </div>
                            <div>
                                <label htmlFor="astroTopic" style={goldLabelStyle}>{tr("परामर्श का मुख्य विषय")}</label>
                                <select id="astroTopic" className="astro-input" value={form.topic} onChange={setField("topic")}>
                                    {ASTRO_TOPICS.map((topic) => (
                                        <option key={topic} value={topic}>{tr(topic)}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="astroMedium" style={goldLabelStyle}>{tr("परामर्श का माध्यम")}</label>
                                <select id="astroMedium" className="astro-input" value={form.medium} onChange={setField("medium")}>
                                    {ASTRO_MEDIUMS.map((medium) => (
                                        <option key={medium} value={medium}>{tr(medium)}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div style={{ marginTop: "1.1rem", textAlign: "left" }}>
                            <label htmlFor="astroQuestion" style={goldLabelStyle}>{tr("आपके मुख्य प्रश्न (वैकल्पिक)")}</label>
                            <textarea
                                id="astroQuestion"
                                className="astro-input"
                                rows={3}
                                placeholder={tr("अपने प्रश्न संक्षेप में लिखें (जैसे: करियर में बदलाव कब सही रहेगा, विवाह या परिवार से जुड़ा प्रश्न)...")}
                                value={form.question}
                                onChange={setField("question")}
                            />
                        </div>

                        <div style={{ marginTop: "1.5rem", textAlign: "center" }}>
                            <button
                                type="button"
                                className="book-btn"
                                style={{ width: "auto", padding: "1.05rem 2.5rem" }}
                                onClick={() => window.open(whatsappLink(buildAstroQueryMessage(form, tr, lang)), "_blank")}
                            >
                                <i className="fab fa-whatsapp"></i> {tr("WhatsApp पर परामर्श अनुरोध भेजें")}
                            </button>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
