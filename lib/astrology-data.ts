import { WHATSAPP_NUMBER } from "@/lib/utils";
import { Lang, Tr, localeOf } from "@/lib/i18n/config";

export type AstrologerCategory = "vedic" | "marriage" | "numerology";
export type AstrologerFilter = "all" | AstrologerCategory;

export interface Astrologer {
    id: string;
    cat: AstrologerCategory;
    avatar: string;
    name: string;
    role: string;
    exp: string;
    fee: string;
}

export const ASTROLOGERS: Astrologer[] = [
    {
        id: "shivendra",
        cat: "vedic",
        avatar: "fas fa-eye",
        name: "आचार्य शिवेंद्र",
        role: "वैदिक ज्योतिष एवं वास्तु विशेषज्ञ",
        exp: "20+ वर्ष का अनुभव | कुंडली विश्लेषण, गोचर व वास्तु शास्त्र में निपुण।",
        fee: "₹1,100 / 30 Min"
    },
    {
        id: "meenakshi",
        cat: "numerology",
        avatar: "fas fa-wand-sparkles",
        name: "डॉ. मीनाक्षी शर्मा",
        role: "टैरो, अंक एवं प्रश्न ज्योतिष",
        exp: "करियर, संबंधों और जीवन के महत्वपूर्ण निर्णयों के लिए स्पष्ट व व्यावहारिक मार्गदर्शन।",
        fee: "₹1,500 / 30 Min"
    },
    {
        id: "raghav_jyotish",
        cat: "marriage",
        avatar: "fas fa-hands-praying",
        name: "पं. राघवेंद्र शास्त्री",
        role: "कुंडली मिलान एवं मुहूर्त शास्त्री",
        exp: "14+ वर्ष का अनुभव | विवाह मिलान, गृह प्रवेश/अनुष्ठान मुहूर्त और पारिवारिक परामर्श।",
        fee: "₹1,100 / 30 Min"
    }
];

export const ASTROLOGER_FILTERS: { key: AstrologerFilter; label: string }[] = [
    { key: "all", label: "सभी विशेषज्ञ" },
    { key: "vedic", label: "वैदिक व वास्तु" },
    { key: "marriage", label: "कुंडली व विवाह" },
    { key: "numerology", label: "अंक व प्रश्न ज्योतिष" }
];

export const ASTRO_TOPICS: string[] = [
    "जन्म कुंडली विश्लेषण",
    "विवाह एवं कुंडली मिलान",
    "करियर एवं व्यवसाय मार्गदर्शन",
    "2027 वार्षिक व गोचर मार्गदर्शन",
    "वास्तु परामर्श",
    "अंक एवं प्रश्न ज्योतिष"
];

export const ASTRO_MEDIUMS: string[] = [
    "ऑडियो कॉल / WhatsApp कॉल",
    "वीडियो कॉल",
    "लिखित / चैट मार्गदर्शन"
];

export interface AstroQueryForm {
    name: string;
    dob: string;
    time: string;
    place: string;
    topic: string;
    medium: string;
    question: string;
}

export const EMPTY_ASTRO_FORM: AstroQueryForm = {
    name: "",
    dob: "",
    time: "",
    place: "",
    topic: ASTRO_TOPICS[0],
    medium: ASTRO_MEDIUMS[0],
    question: ""
};

export function whatsappLink(text: string): string {
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

// English names for the team summary added to non-English WhatsApp messages (same order as the lists above).
const ASTRO_TOPICS_EN = [
    "Birth chart analysis",
    "Marriage and horoscope matching",
    "Career and business guidance",
    "2027 yearly and transit guidance",
    "Vastu consultation",
    "Numerology and Prashna astrology"
];
const ASTRO_MEDIUMS_EN = ["Audio call / WhatsApp call", "Video call", "Written / chat guidance"];

export function buildAstrologerBookingMessage({ id, name, fee }: Astrologer, tr: Tr, lang: Lang): string {
    let msg = tr("नमस्ते! मुझे *{name}* ({fee}) जी से ज्योतिष परामर्श बुक करना है।", { name, fee: tr(fee) });
    if (lang !== "en") msg += `\n\n[English] Astrology consultation booking: ${id}, ${fee}`;
    return msg;
}

/** Formats a date or time input value for the customer's language; returns the raw value if it cannot be parsed. */
function formatInput(iso: string, raw: string, lang: Lang, options: Intl.DateTimeFormatOptions): string {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? raw : new Intl.DateTimeFormat(localeOf(lang), options).format(date);
}

export function buildAstroQueryMessage(form: AstroQueryForm, tr: Tr, lang: Lang): string {
    const name = form.name.trim();
    const place = form.place.trim();
    const question = form.question.trim();
    const missing = tr("उल्लिखित नहीं");
    const dob = form.dob ? formatInput(`${form.dob}T00:00`, form.dob, lang, { day: "numeric", month: "long", year: "numeric" }) : missing;
    const time = form.time ? formatInput(`2000-01-01T${form.time}`, form.time, lang, { hour: "numeric", minute: "2-digit" }) : missing;

    let msg = [
        tr("नमस्ते! मुझे ज्योतिष परामर्श लेना है:"),
        `• ${tr("नाम")}: ${name || tr("जिज्ञासु")}`,
        `• ${tr("जन्मतिथि")}: ${dob}`,
        `• ${tr("जन्म समय")}: ${time}`,
        `• ${tr("जन्म स्थान")}: ${place || missing}`,
        `• ${tr("विषय")}: ${tr(form.topic)}`,
        `• ${tr("माध्यम")}: ${tr(form.medium)}`
    ].join("\n");
    if (question) {
        msg += `\n• ${tr("प्रश्न")}: ${question}`;
    }
    if (lang !== "en") {
        const topic = ASTRO_TOPICS_EN[ASTRO_TOPICS.indexOf(form.topic)] ?? form.topic;
        const medium = ASTRO_MEDIUMS_EN[ASTRO_MEDIUMS.indexOf(form.medium)] ?? form.medium;
        msg += `\n\n[English] Astrology consultation request\nName: ${name || "not given"}\nDOB: ${form.dob || "not given"}\nTime: ${form.time || "not given"}\nPlace: ${place || "not given"}\nTopic: ${topic}\nMode: ${medium}`;
    }
    return msg;
}
