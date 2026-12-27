"use client";
import { ChangeEvent, FormEvent, useMemo, useState } from "react";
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
    buildAstroQueryMessage,
    whatsappLink
} from "@/lib/astrology-data";
import { MOBILE_RE, saveEnquiry, saveServiceBooking, useSessionUser } from "./service-booking";
import ServicePayPrompt from "./ServicePayPrompt";

/** An astrologer; `serviceId` is set only when the astrologer is a priced service row in the database. */
export type AstrologerItem = Astrologer & { serviceId?: string };

type Booked = { id: string | null; serviceId?: string };

export default function AstrologyPage({ items }: { items: AstrologerItem[] }) {
    const { lang, tr, bi } = useLang();
    const user = useSessionUser();
    const [filter, setFilter] = useState<AstrologerFilter>("all");
    const [form, setForm] = useState<AstroQueryForm>(EMPTY_ASTRO_FORM);
    const [phone, setPhone] = useState("");
    const [selectedId, setSelectedId] = useState("");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [booked, setBooked] = useState<Booked | null>(null);

    const astrologers = useMemo(
        () => items.filter((a) => filter === "all" || a.cat === filter),
        [items, filter]
    );
    const selected = items.find((a) => a.id === selectedId) ?? null;

    const setField =
        (key: keyof AstroQueryForm) =>
        (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
            setForm((prev) => ({ ...prev, [key]: e.target.value }));

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (submitting) return;
        const name = form.name.trim();
        const place = form.place.trim();
        const trimmedPhone = phone.trim();
        if (!name || !MOBILE_RE.test(trimmedPhone)) {
            setError(tr("कृपया अपना नाम और 10 अंकों का मोबाइल नंबर लिखें।"));
            return;
        }
        setError("");
        setSubmitting(true);
        const details = [
            `DOB: ${form.dob || "-"}`,
            `Time: ${form.time || "-"}`,
            `Place: ${place || "-"}`,
            `Medium: ${form.medium}`,
            `Question: ${form.question.trim().slice(0, 500) || "-"}`
        ].join("\n");
        // Priced astrologers keep the paid booking flow; everything else is saved as a guidance enquiry.
        const result = selected?.serviceId
            ? await saveServiceBooking({
                bookingKind: "astrology",
                fullName: name,
                phone: trimmedPhone,
                poojaType: [form.topic, selected.name].filter(Boolean).join(" - ").slice(0, 200),
                address: place || "Online Consultation",
                lang,
                specialInstructions: details,
                serviceId: selected.serviceId
            })
            : await saveEnquiry({
                topic: "astrology",
                fullName: name,
                phone: trimmedPhone,
                message: [form.topic, selected?.name, details].filter(Boolean).join("\n").slice(0, 2000),
                lang
            });
        setSubmitting(false);
        if ("reason" in result) {
            setError(
                result.reason === "login"
                    ? tr("बुकिंग के लिए कृपया लॉगिन करें।")
                    : tr("बुकिंग सहेजी नहीं जा सकी। कृपया पुनः प्रयास करें।")
            );
            return;
        }
        const message = buildAstroQueryMessage(form, tr, lang);
        const ref = result.id ? `\n\nBooking ref: ${result.id}${selected ? `\nAstrologer: ${selected.name}` : ""}` : "";
        window.open(whatsappLink(message + ref), "_blank");
        setBooked({ id: result.id, serviceId: selected?.serviceId });
    };

    return (
        <div className="astro-page">
            <SubNavbar>
                <li><Link className="nav-link" href="/horoscope"><i className="fas fa-star"></i> {tr("राशिफल व 2027")}</Link></li>
                <li><Link className="nav-link" href="/panchang"><i className="fas fa-calendar-alt"></i> {tr("पंचांग")}</Link></li>
                <li><Link className="nav-link" href="/"><i className="fas fa-arrow-left"></i> {tr("होम वापस जाएं")}</Link></li>
            </SubNavbar>

            <Reveal />

            {/* HERO & HIGHLIGHTS */}
            <section className="section astro-hero">
                <div className="container">
                    <div className="section-header">
                        <h1 className="section-title">
                            {tr("वैदिक")} <span className="astro-accent">{tr("ज्योतिष परामर्श")}</span>
                        </h1>
                        <p className="section-subtitle">
                            {tr("जन्म कुंडली, विवाह व गुण मिलान, करियर दिशा, मुहूर्त और वास्तु — अनुभवी आचार्यों व ज्योतिषियों से स्पष्ट, व्यावहारिक और भय-मुक्त मार्गदर्शन।")}
                        </p>

                        <div className="astro-hero-actions">
                            <a href="#astroBookingFormSection" className="book-btn astro-cta">
                                <i className="fab fa-whatsapp"></i> {tr("जन्म विवरण भेजकर परामर्श लें")}
                            </a>
                            <a href="#astrologersSection" className="tool-tab astro-cta astro-cta--alt">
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
            <section className="section astro-topics">
                <div className="container">
                    <h2 className="astro-section-title astro-section-title--tight">{tr("प्रमुख परामर्श विषय")}</h2>
                    <p className="astro-muted">{tr("जीवन के विभिन्न चरणों में स्पष्ट निर्णय के लिए परामर्श क्षेत्र चुनें:")}</p>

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
            <section id="astrologersSection" className="section astro-people-section">
                <div className="container">
                    <h2 className="astro-section-title">{tr("हमारे अनुभवी ज्योतिषी एवं परामर्शदाता")}</h2>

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
                                <p className="astro-role">{tr(person.role)}</p>
                                <p className="astro-exp">{tr(person.exp)}</p>
                                <div className="service-price astro-fee">{tr(person.fee)}</div>
                                <a
                                    href="#astroBookingFormSection"
                                    className="book-btn"
                                    onClick={() => setSelectedId(person.id)}
                                >
                                    <i className="fas fa-calendar-check"></i> {tr("अभी बुक करें")}
                                </a>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* DETAILED BIRTH DETAILS & CONSULTATION FORM */}
            <section id="astroBookingFormSection" className="section astro-booking-section">
                <div className="container">
                    <div className="astro-form-panel">
                        <h2 className="astro-form-title">
                            <i className="fas fa-star-and-crescent astro-accent"></i> {tr("अपना जन्म विवरण और प्रश्न भेजें")}
                        </h2>
                        <p className="astro-muted">
                            {tr("सटीक मार्गदर्शन के लिए अपनी जन्मतिथि, समय और स्थान भरें — बुकिंग सहेजकर विवरण WhatsApp पर तैयार हो जाएगा।")}
                        </p>
                        {selected && (
                            <p className="astro-muted">
                                {tr("चुने गए ज्योतिषी")}: <strong>{selected.name}</strong>
                            </p>
                        )}

                        {user === null && (
                            <div className="astro-submit-row">
                                <p className="astro-muted">{tr("बुकिंग के लिए कृपया लॉगिन करें।")}</p>
                                <Link className="book-btn" href="/login?next=%2Fastrology">{tr("लॉगिन करें")}</Link>{" "}
                                <Link className="tool-tab" href="/login?tab=signup&next=%2Fastrology">{tr("नया खाता बनाएं")}</Link>
                            </div>
                        )}

                        {user !== null && booked && (
                            <div className="astro-submit-row">
                                <p className="astro-muted">
                                    {tr("बुकिंग सफल! WhatsApp पर संदेश भेजें।")}
                                    {booked.id ? ` ${tr("बुकिंग संदर्भ")}: ${booked.id}` : ""}
                                </p>
                                {booked.id && booked.serviceId && <ServicePayPrompt bookingId={booked.id} />}
                            </div>
                        )}

                        {user !== null && !booked && (
                        <form noValidate onSubmit={handleSubmit}>
                        <div className="astro-form-grid">
                            <div>
                                <label htmlFor="astroName" className="astro-field-label">{tr("आपका नाम")}</label>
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
                                <label htmlFor="astroPhone" className="astro-field-label">{tr("आपका मोबाइल नंबर")}</label>
                                <input
                                    id="astroPhone"
                                    type="tel"
                                    className="astro-input"
                                    placeholder={tr("10 अंकों का मोबाइल नंबर")}
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                />
                            </div>
                            <div>
                                <label htmlFor="astroDob" className="astro-field-label">{tr("जन्मतिथि (Date of Birth)")}</label>
                                <input id="astroDob" type="date" min="1900-01-01" max="2100-12-31" className="astro-input" value={form.dob} onChange={setField("dob")} />
                            </div>
                            <div>
                                <label htmlFor="astroTime" className="astro-field-label">{tr("जन्म समय (अनुमानित भी चल सकता है)")}</label>
                                <input id="astroTime" type="time" className="astro-input" value={form.time} onChange={setField("time")} />
                            </div>
                            <div>
                                <label htmlFor="astroPlace" className="astro-field-label">{tr("जन्म स्थान (शहर / जिला / राज्य)")}</label>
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
                                <label htmlFor="astroTopic" className="astro-field-label">{tr("परामर्श का मुख्य विषय")}</label>
                                <select id="astroTopic" className="astro-input" value={form.topic} onChange={setField("topic")}>
                                    {ASTRO_TOPICS.map((topic) => (
                                        <option key={topic} value={topic}>{tr(topic)}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="astroMedium" className="astro-field-label">{tr("परामर्श का माध्यम")}</label>
                                <select id="astroMedium" className="astro-input" value={form.medium} onChange={setField("medium")}>
                                    {ASTRO_MEDIUMS.map((medium) => (
                                        <option key={medium} value={medium}>{tr(medium)}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="astro-field-tight">
                            <label htmlFor="astroQuestion" className="astro-field-label">{tr("आपके मुख्य प्रश्न (वैकल्पिक)")}</label>
                            <textarea
                                id="astroQuestion"
                                className="astro-input"
                                rows={3}
                                placeholder={tr("अपने प्रश्न संक्षेप में लिखें (जैसे: करियर में बदलाव कब सही रहेगा, विवाह या परिवार से जुड़ा प्रश्न)...")}
                                value={form.question}
                                onChange={setField("question")}
                            />
                        </div>

                        {error && <p role="alert" className="astro-muted">{error}</p>}

                        <p className="astro-muted">
                            {bi(
                                "यह सेवा केवल मार्गदर्शन के लिए है। ज्योतिष परामर्श चिकित्सा, कानूनी या वित्तीय सलाह का विकल्प नहीं है।",
                                "This is guidance only. Astrology consultation is not a substitute for medical, legal or financial advice."
                            )}
                        </p>
                        <div className="astro-submit-row">
                            <button
                                type="submit"
                                className="book-btn astro-cta--submit"
                                disabled={submitting}
                            >
                                <i className="fab fa-whatsapp"></i> {submitting ? tr("बुकिंग सहेजी जा रही है...") : tr("बुकिंग सहेजें और WhatsApp पर भेजें")}
                            </button>
                        </div>
                        </form>
                        )}
                    </div>
                </div>
            </section>
        </div>
    );
}
