import { WHATSAPP_NUMBER } from "@/lib/utils";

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

export function buildAstrologerBookingMessage(name: string, fee: string): string {
    return `नमस्ते! मुझे *${name}* (${fee}) जी से ज्योतिष परामर्श बुक करना है।`;
}

export function buildAstroQueryMessage(form: AstroQueryForm): string {
    const name = form.name.trim() || "जिज्ञासु";
    const dob = form.dob || "उल्लिखित नहीं";
    const time = form.time || "उल्लिखित नहीं";
    const place = form.place.trim() || "उल्लिखित नहीं";
    const question = form.question.trim();

    let msg = `नमस्ते! मुझे ज्योतिष परामर्श लेना है:\n• नाम: ${name}\n• जन्मतिथि: ${dob}\n• जन्म समय: ${time}\n• जन्म स्थान: ${place}\n• विषय: ${form.topic}\n• माध्यम: ${form.medium}`;
    if (question) {
        msg += `\n• प्रश्न: ${question}`;
    }
    return msg;
}
