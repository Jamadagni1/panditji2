"use client";
import { FormEvent, useRef, useState } from "react";
import Link from "@/components/LocalLink";
import { useLang } from "@/lib/lang";
import Reveal from "@/components/Reveal";
import SubNavbar from "@/components/SubNavbar";
import SiteImage from "@/components/gallery/SiteImage";
import { useDialog } from "@/components/gallery/useDialog";
import { WHATSAPP_NUMBER } from "@/lib/utils";
import { Lang, localeOf } from "@/lib/i18n/config";
import { MOBILE_RE, saveServiceBooking, useSessionUser } from "@/components/astrology/service-booking";

type Category = "fitness" | "traditional" | "healing";
type Filter = "all" | Category;

type YogaProgram = {
    id: string;
    cat: Category;
    imgKey: string;
    fallbackUrl: string;
    badge: string;
    isHot: boolean;
    title: string;
    desc: string;
    benefits: string[];
    asanas: string;
};

const HOT_YOGA: YogaProgram = {
    id: "hot_yoga",
    cat: "fitness",
    imgKey: "yoga_hot",
    fallbackUrl: "https://images.unsplash.com/photo-1518611012118-696072aa579a?w=800&q=80",
    badge: "हॉट योग (Hot Yoga)",
    isHot: true,
    title: "हॉट योग (Hot Yoga)",
    desc: "नियंत्रित गर्म वातावरण में गतिशील व स्थिर आसनों का क्रम, जिससे शरीर की जकड़न खुलती है, पसीने से डिटॉक्स होता है और सहनशक्ति बढ़ती है।",
    benefits: [
        "गहरा लचीलापन व मांसपेशियों की जकड़न में राहत",
        "तेज़ कैलोरी बर्न, डिटॉक्स और स्टैमिना वृद्धि",
        "श्वास नियंत्रण व मानसिक एकाग्रता"
    ],
    asanas: "ताड़ासन, उत्कटासन, गरुड़ासन, त्रिकोणासन, भुजंगासन, धनुरासन एवं शवासन"
};

const YOGA_PROGRAMS: YogaProgram[] = [
    HOT_YOGA,
    {
        id: "hatha_yoga",
        cat: "traditional",
        imgKey: "yoga_hatha",
        fallbackUrl: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800&q=80",
        badge: "पारंपरिक आधार",
        isHot: false,
        title: "पारंपरिक हठ योग",
        desc: "शरीर और मन के संतुलन के लिए शास्त्रीय आसन, षट्कर्म और बंध-मुद्राओं का क्रमबद्ध अभ्यास। शुरुआती साधकों के लिए सर्वोत्तम।",
        benefits: [
            "रीढ़ की हड्डी और जोड़ों की मजबूती",
            "पाचन तंत्र व रोग प्रतिरोधक क्षमता में सुधार",
            "सही बॉडी पोस्चर और ऊर्जा संतुलन"
        ],
        asanas: "वृक्षासन, पश्चिमोत्तानासन, अर्धमत्स्येन्द्रासन, सेतुबंधासन, सर्वांगासन"
    },
    {
        id: "meditation_pranayama",
        cat: "healing",
        imgKey: "yoga_meditation",
        fallbackUrl: "https://images.unsplash.com/photo-1506126613408-eca07ce868773?w=800&q=80",
        badge: "मानसिक शांति",
        isHot: false,
        title: "ध्यान एवं प्राणायाम",
        desc: "तनाव, बेचैनी और अनिद्रा दूर करने के लिए अनुलोम-विलोम, भ्रामरी, नाड़ी शोधन और वैदिक मंत्र-ध्यान।",
        benefits: [
            "तनाव, एंग्जायटी और क्रोध पर नियंत्रण",
            "फेफड़ों की क्षमता और ऑक्सीजन स्तर में वृद्धि",
            "गहरी एकाग्रता व भावनात्मक स्थिरता"
        ],
        asanas: "नाड़ी शोधन, भ्रामरी, कपालभाति, उज्जायी प्राणायाम एवं सोऽहम् ध्यान"
    },
    {
        id: "therapeutic_yoga",
        cat: "healing",
        imgKey: "yoga_therapy",
        fallbackUrl: "https://images.unsplash.com/photo-1599901860904-17e08c3d4e0e?w=800&q=80",
        badge: "चिकित्सा योग",
        isHot: false,
        title: "थेरेप्यूटिक (चिकित्सा) योग",
        desc: "कमर दर्द, सर्वाइकल, थायराइड, मधुमेह, उच्च रक्तचाप और PCOD के लिए सुरक्षित व लक्षित योग अभ्यास।",
        benefits: [
            "कमर व गर्दन दर्द में बिना झटके के आराम",
            "हार्मोनल संतुलन और मेटाबॉलिज़्म सुधार",
            "व्यक्तिगत स्वास्थ्य रिपोर्ट के अनुसार कस्टम रूटीन"
        ],
        asanas: "मार्जरीआसन, मकरासन, भुजंगासन, बद्धकोणासन, विपरीतकराणी"
    },
    {
        id: "yoga_nidra",
        cat: "healing",
        imgKey: "yoga_nidra",
        fallbackUrl: "https://images.unsplash.com/photo-1515377905703-c4788e51af15?w=800&q=80",
        badge: "डीप रिलैक्सेशन",
        isHot: false,
        title: "योग निद्रा (Yogic Sleep)",
        desc: "जाग्रत और निद्रा के मध्य की चेतन विश्राम अवस्था — 30 मिनट का अभ्यास कई घंटों की गहरी नींद जैसा विश्राम देता है।",
        benefits: [
            "अनिद्रा (Insomnia) और मानसिक थकान से मुक्ति",
            "अवचेतन मन की शांति और स्मरण शक्ति में वृद्धि",
            "ब्लड प्रेशर और हृदय गति का संतुलन"
        ],
        asanas: "शवासन में संकल्प, अंग-न्यास, श्वास-सजगता एवं मानस दर्शन"
    },
    {
        id: "ashtanga_power",
        cat: "fitness",
        imgKey: "yoga_ashtanga",
        fallbackUrl: "https://images.unsplash.com/photo-1575052814086-f385e2e2ad1b?w=800&q=80",
        badge: "शक्ति व प्रवाह",
        isHot: false,
        title: "अष्टांग एवं पावर योग",
        desc: "श्वास और गति के तालमेल (विन्यास प्रवाह) के साथ शरीर की ताकत, कोर स्ट्रेंथ और सहनशक्ति बढ़ाने वाला अभ्यास।",
        benefits: [
            "कोर मसल्स और बाजुओं-पैरों की मजबूती",
            "शरीर का सुगठित आकार और उच्च ऊर्जा",
            "संतुलन व शारीरिक फुर्ती"
        ],
        asanas: "सूर्य नमस्कार A & B, वीरभद्रासन I-II, चतुरंग दण्डासन, नावासन"
    },
    {
        id: "surya_namaskar",
        cat: "traditional",
        imgKey: "yoga_surya",
        fallbackUrl: "https://images.unsplash.com/photo-1508672019048-805c876b67e2?w=800&q=80",
        badge: "प्रातः साधना",
        isHot: false,
        title: "सूर्य नमस्कार एवं प्रातः साधना",
        desc: "12 मंत्रों और 12 आसनों के साथ संपूर्ण शरीर का व्यायाम — सुबह की शुरुआत ऊर्जा और सकारात्मकता के साथ।",
        benefits: [
            "सिर्फ 20 मिनट में पूरे शरीर का व्यायाम",
            "रक्त संचार और रीढ़ की लचक में सुधार",
            "दिनभर ताज़गी और स्फूर्ति"
        ],
        asanas: "प्रणामासन से ताड़ासन तक 12 मंत्रयुक्त सूर्य नमस्कार चक्र"
    },
    {
        id: "prenatal_yoga",
        cat: "healing",
        imgKey: "yoga_prenatal",
        fallbackUrl: "https://images.unsplash.com/photo-1518310383802-640c2de311b2?w=800&q=80",
        badge: "महिला स्वास्थ्य",
        isHot: false,
        title: "गर्भावस्था (Prenatal) एवं महिला योग",
        desc: "गर्भवती माताओं और महिलाओं के लिए सौम्य आसन, श्रोणि (Pelvic) मजबूती और शांत श्वास अभ्यास।",
        benefits: [
            "कमर दर्द व पैरों की सूजन में राहत",
            "माँ और शिशु के लिए शांत व सकारात्मक वातावरण",
            "तिमाही (Trimester) के अनुसार सुरक्षित अभ्यास"
        ],
        asanas: "सुखासन, तितली आसन, ताड़ासन, अनुलोम-विलोम एवं भ्रामरी"
    }
];

const FILTERS: { key: Filter; label: string }[] = [
    { key: "all", label: "सभी योग प्रकार" },
    { key: "fitness", label: "हॉट योग, अष्टांग व फिटनेस" },
    { key: "traditional", label: "हठ योग व सूर्य नमस्कार" },
    { key: "healing", label: "चिकित्सा, ध्यान व योग निद्रा" }
];

const STYLE_OPTIONS = [
    "हॉट योग (Hot Yoga)",
    "पारंपरिक हठ योग",
    "ध्यान एवं प्राणायाम",
    "थेरेप्यूटिक (चिकित्सा) योग",
    "योग निद्रा (Deep Relaxation)",
    "अष्टांग एवं पावर योग",
    "सूर्य नमस्कार एवं प्रातः साधना",
    "गर्भावस्था (Prenatal) एवं महिला योग"
];

const MODE_OPTIONS = ["ऑनलाइन लाइव (1-on-1)", "घर पर विज़िट (Home Visit)", "ग्रुप बैच"];

const TIME_OPTIONS = [
    "सुबह 06:00 - 08:00 AM",
    "सुबह 08:00 - 10:00 AM",
    "शाम 05:00 - 07:00 PM",
    "रात्रि 07:00 - 09:00 PM"
];

function openWhatsApp(message: string) {
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
}

/** English names of the option values, for the team summary under a translated message. */
const ENGLISH: Record<string, string> = {
    "हॉट योग (Hot Yoga)": "Hot Yoga",
    "पारंपरिक हठ योग": "Traditional Hatha Yoga",
    "ध्यान एवं प्राणायाम": "Meditation & Pranayama",
    "थेरेप्यूटिक (चिकित्सा) योग": "Therapeutic Yoga",
    "योग निद्रा (Yogic Sleep)": "Yoga Nidra",
    "योग निद्रा (Deep Relaxation)": "Yoga Nidra (Deep Relaxation)",
    "अष्टांग एवं पावर योग": "Ashtanga & Power Yoga",
    "सूर्य नमस्कार एवं प्रातः साधना": "Surya Namaskar & Morning Practice",
    "गर्भावस्था (Prenatal) एवं महिला योग": "Prenatal & Women's Yoga",
    "ऑनलाइन लाइव (1-on-1)": "Online live (1-on-1)",
    "घर पर विज़िट (Home Visit)": "Home visit",
    "ग्रुप बैच": "Group batch",
    "सुबह 06:00 - 08:00 AM": "Morning 06:00 - 08:00 AM",
    "सुबह 08:00 - 10:00 AM": "Morning 08:00 - 10:00 AM",
    "शाम 05:00 - 07:00 PM": "Evening 05:00 - 07:00 PM",
    "रात्रि 07:00 - 09:00 PM": "Night 07:00 - 09:00 PM"
};

const withSummary = (message: string, lang: Lang, summary: string) =>
    lang === "en" ? message : `${message}\n\n[English] ${summary}`;

export default function YogaPage() {
    const { lang, tr, bi } = useLang();
    const rating = (value: number) => new Intl.NumberFormat(localeOf(lang), { minimumFractionDigits: 1 }).format(value);
    const [filter, setFilter] = useState<Filter>("all");
    const [detail, setDetail] = useState<{ id: string; open: boolean } | null>(null);
    const [userName, setUserName] = useState("");
    const [nameError, setNameError] = useState("");
    const [style, setStyle] = useState(STYLE_OPTIONS[0]);
    const [mode, setMode] = useState(MODE_OPTIONS[0]);
    const [time, setTime] = useState(TIME_OPTIONS[0]);
    const nameRef = useRef<HTMLInputElement>(null);
    const modalRef = useRef<HTMLDivElement>(null);
    const user = useSessionUser();
    const [phone, setPhone] = useState("");
    const [formError, setFormError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [booked, setBooked] = useState(false);

    const activeItem = YOGA_PROGRAMS.find((x) => x.id === detail?.id) ?? null;
    const filtered = YOGA_PROGRAMS.filter((item) => filter === "all" || item.cat === filter);

    const closeDetail = () => setDetail((d) => (d ? { ...d, open: false } : d));

    const chooseProgram = (title: string) => {
        const match = STYLE_OPTIONS.find((option) => option === title);
        if (match) setStyle(match);
        closeDetail();
        document.getElementById("yogaBookingSection")?.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    useDialog(detail?.open ?? false, modalRef, closeDetail);

    const submitBookingForm = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (submitting) return;
        const name = userName.trim();
        const trimmedPhone = phone.trim();
        if (!name) {
            setNameError("कृपया अपना नाम लिखें");
            nameRef.current?.focus();
            return;
        }
        if (!MOBILE_RE.test(trimmedPhone)) {
            setFormError(tr("कृपया 10 अंकों का मोबाइल नंबर लिखें।"));
            return;
        }
        setNameError("");
        setFormError("");
        setSubmitting(true);
        const result = await saveServiceBooking({
            bookingKind: "yoga",
            fullName: name,
            phone: trimmedPhone,
            poojaType: style,
            address: mode,
            lang,
            timeSlot: time,
            specialInstructions: `Mode: ${ENGLISH[mode] ?? mode}; Style: ${ENGLISH[style] ?? style}; Preferred time: ${ENGLISH[time] ?? time}`
        });
        setSubmitting(false);
        if ("reason" in result) {
            setFormError(
                result.reason === "login"
                    ? tr("बुकिंग के लिए कृपया लॉगिन करें।")
                    : tr("बुकिंग सहेजी नहीं जा सकी। कृपया पुनः प्रयास करें।")
            );
            return;
        }
        const message = [
            tr("नमस्ते! मुझे पर्सनल योग क्लास बुक करनी है:"),
            `• ${tr("नाम")}: ${name}`,
            `• ${tr("योग विधा")}: ${tr(style)}`,
            `• ${tr("माध्यम")}: ${tr(mode)}`,
            `• ${tr("पसंदीदा समय")}: ${tr(time)}`
        ].join("\n");
        const summary = `Personal yoga class request. Name: ${name}; Style: ${ENGLISH[style]}; Mode: ${ENGLISH[mode]}; Preferred time: ${ENGLISH[time]}`;
        const ref = result.id ? `\n\nBooking ref: ${result.id}` : "";
        openWhatsApp(withSummary(message, lang, summary) + ref);
        setBooked(true);
    };

    return (
        <div className="yoga-page">
            <Reveal />
            <SubNavbar>
                <li><Link className="nav-link" href="/gallery"><i className="fas fa-images"></i>{" "}{tr("गैलरी")}</Link></li>
                <li><Link className="nav-link" href="/tools"><i className="fas fa-tools"></i>{" "}{tr("पूजा टूल्स")}</Link></li>
                <li><Link className="nav-link" href="/"><i className="fas fa-arrow-left"></i>{" "}{tr("होम वापस जाएं")}</Link></li>
            </SubNavbar>

            {/* HERO SECTION */}
            <section className="section yoga-hero">
                <div className="container">
                    <div className="section-header">
                        <h1 className="section-title">{tr("पर्सनल")} {tr("योग एवं ध्यान")} {tr("केंद्र")}</h1>
                        <p className="section-subtitle">{tr("शास्त्रीय हठ योग, हॉट योग (Hot Yoga), प्राणायाम, योग निद्रा और चिकित्सा योग — प्रमाणित योगाचार्यों के मार्गदर्शन में घर पर या ऑनलाइन लाइव सत्र।")}</p>

                        <div className="yoga-hero-actions">
                            <a href="#yogaBookingSection" className="book-btn yoga-cta yoga-cta--success">
                                <i className="fas fa-calendar-check"></i>{" "}{tr("निःशुल्क ट्रायल क्लास बुक करें")}
                            </a>
                            <a href="#yogaProgramsSection" className="yoga-detail-btn yoga-cta">
                                <i className="fas fa-spa"></i>{" "}{tr("सभी योग प्रकार देखें")}
                            </a>
                        </div>
                    </div>

                    <div className="yoga-stats-bar">
                        <div className="yoga-stat-card">
                            <h3>{tr("8+ विधाएँ")}</h3>
                            <p>{tr("हठ, हॉट योग, अष्टांग, चिकित्सा व योग निद्रा")}</p>
                        </div>
                        <div className="yoga-stat-card">
                            <h3>{tr("1-on-1 ध्यान")}</h3>
                            <p>{tr("आपके शरीर और स्वास्थ्य के अनुसार अभ्यास")}</p>
                        </div>
                        <div className="yoga-stat-card">
                            <h3>{tr("घर / ऑनलाइन")}</h3>
                            <p>{tr("सुबह 5:30 से रात 9:00 तक लचीला समय")}</p>
                        </div>
                        <div className="yoga-stat-card">
                            <h3>{tr("YCB प्रमाणित")}</h3>
                            <p>{tr("अनुभवी एवं शास्त्रीय योग प्रशिक्षक")}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* ALL YOGA STYLES SECTION */}
            <section id="yogaProgramsSection" className="section yoga-programs-section">
                <div className="container">
                    <h2 className="yoga-programs-title">{tr("विभिन्न योग विधाएँ एवं अभ्यास")}</h2>

                    <div className="yoga-filter-bar">
                        {FILTERS.map((f) => (
                            <button
                                key={f.key}
                                type="button"
                                className={`yoga-filter-btn${filter === f.key ? " active" : ""}`}
                                aria-pressed={filter === f.key}
                                onClick={() => setFilter(f.key)}
                            >
                                {tr(f.label)}
                            </button>
                        ))}
                    </div>

                    <div className="yoga-cards-grid" id="yogaCardsGrid">
                        {filtered.map((item) => (
                            <div key={item.id} className={`yoga-program-card${item.isHot ? " hot-yoga-highlight" : ""}`}>
                                <div className="yoga-img-wrap">
                                    <SiteImage
                                        imgKey={item.imgKey}
                                        alt={tr(item.title)}
                                        fallback={item.fallbackUrl}
                                    />
                                    <span className={`yoga-badge${item.isHot ? " hot-badge" : ""}`}>{item.isHot && <i className="fas fa-fire-flame-curved"></i>} {tr(item.badge)}</span>
                                </div>
                                <div className="yoga-card-body">
                                    <h3 className={`yoga-card-title${item.isHot ? " yoga-card-title--hot" : ""}`}>{tr(item.title)}</h3>
                                    <p className="yoga-card-desc">{tr(item.desc)}</p>
                                    <ul className="yoga-benefits-list">
                                        {item.benefits.map((b) => (
                                            <li key={b}><i className="fas fa-check-circle"></i>{tr(b)}</li>
                                        ))}
                                    </ul>
                                    <div className="yoga-btn-group">
                                        <button
                                            type="button"
                                            className={`book-btn yoga-demo-btn${item.isHot ? " yoga-demo-btn--hot" : ""}`}
                                            onClick={() => chooseProgram(item.title)}
                                        >
                                            <i className="fab fa-whatsapp"></i>{" "}{tr("डेमो बुक करें")}
                                        </button>
                                        <button type="button" className="yoga-detail-btn" onClick={() => setDetail({ id: item.id, open: true })}>
                                            <i className="fas fa-info-circle"></i>{" "}{tr("विवरण")}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* HOT YOGA SPECIAL FEATURE SPOTLIGHT */}
                    <div className="hot-yoga-spotlight">
                        <div>
                            <SiteImage imgKey="yoga_hot" alt={tr("Hot Yoga Practice")} fallback={HOT_YOGA.fallbackUrl} />
                        </div>
                        <div>
                            <span className="yoga-kicker">
                                <i className="fas fa-fire"></i>{" "}{tr("विशेष आकर्षण • HOT YOGA")}
                            </span>
                            <h2 className="yoga-spotlight-title">{tr("हॉट योग (Hot Yoga) — गहन डिटॉक्स व लचीलापन")}</h2>
                            <p className="yoga-spotlight-copy">
                                {tr("नियंत्रित गर्म वातावरण में किए जाने वाले विशेष आसनों का क्रम, जो मांसपेशियों की जकड़न को तेज़ी से खोलता है, पसीने के माध्यम से शरीर का प्राकृतिक डिटॉक्स करता है और कैलोरी बर्न व सहनशक्ति (Stamina) को बढ़ाता है।")}
                            </p>
                            <ul className="yoga-benefits-list yoga-hot-list">
                                <li><i className="fas fa-fire-alt"></i>{" "}{tr("मांसपेशियों का गहरा लचीलापन और जोड़ों की जकड़न में राहत")}</li>
                                <li><i className="fas fa-fire-alt"></i>{" "}{tr("तेज़ मेटाबॉलिज़्म, वजन नियंत्रण और हृदय-श्वसन क्षमता में सुधार")}</li>
                                <li><i className="fas fa-fire-alt"></i>{" "}{tr("प्रशिक्षित योगाचार्य की निगरानी में सुरक्षित श्वास व हाइड्रेशन गाइड")}</li>
                            </ul>
                            <button
                                type="button"
                                className="book-btn yoga-cta yoga-cta--primary"
                                onClick={() => chooseProgram(HOT_YOGA.title)}
                            >
                                <i className="fab fa-whatsapp"></i>{" "}{tr("हॉट योग सत्र बुक करें")}
                            </button>
                        </div>
                    </div>
                </div>
            </section>

            {/* INSTRUCTORS SECTION */}
            <section className="section yoga-instructors">
                <div className="container">
                    <h2 className="yoga-instructors-title">
                        {tr("हमारे प्रमाणित")}{" "}<span className="yoga-text-success">{tr("योगाचार्य")}</span>
                    </h2>

                    <div className="pandits-grid">
                        <div className="pandit-card">
                            <div className="pandit-avatar yoga-avatar--success"><i className="fas fa-person-praying"></i></div>
                            <h3>{tr("आचार्य पतंजलि")}</h3>
                            <div className="rating"><i className="fas fa-star"></i><i className="fas fa-star"></i><i className="fas fa-star"></i><i className="fas fa-star"></i><i className="fas fa-star"></i> <span>{rating(5)}</span></div>
                            <p className="yoga-muted">{tr("15+ वर्ष का अनुभव। पारंपरिक हठ योग, हॉट योग और अष्टांग योग विशेषज्ञ। आयुष मंत्रालय (YCB) से प्रमाणित।")}</p>
                        </div>
                        <div className="pandit-card">
                            <div className="pandit-avatar yoga-avatar--success"><i className="fas fa-spa"></i></div>
                            <h3>{tr("योगिनी सौम्या")}</h3>
                            <div className="rating"><i className="fas fa-star"></i><i className="fas fa-star"></i><i className="fas fa-star"></i><i className="fas fa-star"></i><i className="fas fa-star-half-alt"></i> <span>{rating(4.9)}</span></div>
                            <p className="yoga-muted">{tr("चिकित्सा योग, योग निद्रा, गर्भावस्था (Prenatal) योग और तनाव प्रबंधन में विशेष योग्यता।")}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* CUSTOM PERSONAL YOGA BOOKING FORM */}
            <section id="yogaBookingSection" className="section yoga-booking-section">
                <div className="container">
                    <div className="yoga-booking-panel">
                        <h2 className="yoga-booking-title"><i className="fas fa-leaf"></i>{" "}{tr("अपनी पर्सनल योग क्लास शेड्यूल करें")}</h2>
                        <p className="yoga-muted">{tr("अपना लक्ष्य और पसंदीदा समय चुनें — हमारे योगाचार्य आपसे संपर्क कर निःशुल्क डेमो सत्र तय करेंगे।")}</p>

                        <form noValidate onSubmit={submitBookingForm}>
                        <div className="yoga-form-grid">
                            <div>
                                <label htmlFor="yogaUserName" className="yoga-field-label">{tr("आपका नाम")}</label>
                                <input
                                    type="text"
                                    id="yogaUserName"
                                    className="yoga-input"
                                    placeholder={tr("अपना नाम लिखें")}
                                    autoComplete="name"
                                    maxLength={80}
                                    aria-required="true"
                                    aria-invalid={nameError ? true : undefined}
                                    aria-describedby={nameError ? "yogaNameError" : undefined}
                                    ref={nameRef}
                                    value={userName}
                                    onChange={(e) => {
                                        setUserName(e.target.value);
                                        if (nameError) setNameError("");
                                    }}
                                />
                                {nameError && <p id="yogaNameError" role="alert" className="yoga-field-error">{tr(nameError)}</p>}
                            </div>
                            <div>
                                <label htmlFor="yogaPhone" className="yoga-field-label">{tr("मोबाइल नंबर")}</label>
                                <input
                                    type="tel"
                                    id="yogaPhone"
                                    className="yoga-input"
                                    placeholder={tr("10 अंकों का मोबाइल नंबर")}
                                    autoComplete="tel"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                />
                            </div>
                            <div>
                                <label htmlFor="yogaStyleSelect" className="yoga-field-label">{tr("योग विधा चुनें")}</label>
                                <select id="yogaStyleSelect" className="yoga-input" value={style} onChange={(e) => setStyle(e.target.value)}>
                                    {STYLE_OPTIONS.map((o) => (
                                        <option key={o} value={o}>{tr(o)}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="yogaModeSelect" className="yoga-field-label">{tr("कक्षा का माध्यम")}</label>
                                <select id="yogaModeSelect" className="yoga-input" value={mode} onChange={(e) => setMode(e.target.value)}>
                                    {MODE_OPTIONS.map((o) => (
                                        <option key={o} value={o}>{tr(o)}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="yogaTimeSelect" className="yoga-field-label">{tr("पसंदीदा समय")}</label>
                                <select id="yogaTimeSelect" className="yoga-input" value={time} onChange={(e) => setTime(e.target.value)}>
                                    {TIME_OPTIONS.map((o) => (
                                        <option key={o} value={o}>{tr(o)}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="yoga-submit-row">
                            <p className="yoga-muted">
                                {bi(
                                    "योग सत्र से पहले अपनी किसी भी स्वास्थ्य समस्या के बारे में प्रशिक्षक को बताएं। यह सामान्य जानकारी है, चिकित्सीय सलाह नहीं।",
                                    "Tell the instructor about any health condition before the session. This is general information, not medical advice."
                                )}
                            </p>
                            {formError && <p role="alert" className="yoga-field-error">{formError}</p>}
                            {booked && <p className="yoga-muted">{tr("बुकिंग सहेजी गई! WhatsApp पर संदेश भेजें।")}</p>}
                            {user === null ? (
                                <>
                                    <p className="yoga-muted">{tr("बुकिंग के लिए कृपया लॉगिन करें।")}</p>
                                    <Link className="book-btn yoga-cta yoga-cta--lg" href="/login?next=%2Fyoga">{tr("लॉगिन करें")}</Link>{" "}
                                    <Link className="tool-tab yoga-cta yoga-cta--lg" href="/login?tab=signup&next=%2Fyoga">{tr("नया खाता बनाएं")}</Link>
                                </>
                            ) : (
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="book-btn yoga-cta yoga-cta--success yoga-cta--lg"
                                >
                                    <i className="fab fa-whatsapp"></i>{" "}
                                    {submitting ? tr("बुकिंग सहेजी जा रही है...") : tr("बुकिंग सहेजें और WhatsApp पर डेमो भेजें")}
                                </button>
                            )}
                        </div>
                        </form>
                    </div>
                </div>
            </section>

            {/* DETAIL MODAL */}
            <div id="yogaDetailModal" className={`yoga-modal${detail?.open ? " open" : ""}`} onClick={closeDetail}>
                <div
                    ref={modalRef}
                    className="yoga-modal-card"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="yogaModalTitle"
                    onClick={(e) => e.stopPropagation()}
                >
                    <button type="button" className="yoga-modal-close" onClick={closeDetail} aria-label={tr("बंद करें")}>&times;</button>
                    <div id="yogaModalBody">
                        {activeItem && (
                            <>
                                <span className={`yoga-kicker${activeItem.isHot ? "" : " yoga-kicker--success"}`}>{tr(activeItem.badge)}</span>
                                <h2 id="yogaModalTitle" className={`yoga-modal-title${activeItem.isHot ? " yoga-modal-title--hot" : ""}`}>{tr(activeItem.title)}</h2>
                                <p className="yoga-modal-desc">{tr(activeItem.desc)}</p>
                                <h4 className="yoga-modal-subtitle"><i className="fas fa-heart"></i>{" "}{tr("प्रमुख लाभ:")}</h4>
                                <ul className="yoga-modal-benefits">
                                    {activeItem.benefits.map((b) => (
                                        <li key={b}>{tr(b)}</li>
                                    ))}
                                </ul>
                                <p className="yoga-asanas-note">
                                    <strong>{tr("प्रमुख आसन एवं अभ्यास:")}</strong> {tr(activeItem.asanas)}
                                </p>
                                <button
                                    type="button"
                                    className={`book-btn yoga-cta yoga-cta--block ${activeItem.isHot ? "yoga-cta--primary" : "yoga-cta--success"}`}
                                    onClick={() => chooseProgram(activeItem.title)}
                                >
                                    <i className="fab fa-whatsapp"></i>{" "}{tr("इस योग सत्र के लिए डेमो बुक करें")}
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
