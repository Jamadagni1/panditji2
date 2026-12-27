export type MuhurtActivityKey = "grihapravesh" | "vivah" | "vehicle" | "business" | "travel";

export type MuhurtGuide = { title: string; goodDays: string; tips: string };

export type DayKal = { rahu: string; yam: string; gulik: string };

export type PanchangData = {
    tithi: string;
    paksha: string;
    nakshatra: string;
    yoga: string;
    karana: string;
    moonSign: string;
    vikramSamvat: number;
    shakaSamvat: number;
    sunrise: string;
    sunset: string;
    moonrise: string;
    moonset: string;
    abhijit: string;
    amrit: string;
    rahu: string;
    yam: string;
    gulik: string;
};

export type ChoghadiyaTone = "good" | "bad" | "neutral";

export type ChoghadiyaRow = { slot: string; name: string; tone: ChoghadiyaTone; note: string };

export const MUHURT_ACTIVITIES: { key: MuhurtActivityKey; label: string }[] = [
    { key: "grihapravesh", label: "गृह प्रवेश" },
    { key: "vivah", label: "विवाह / मांगलिक" },
    { key: "vehicle", label: "वाहन / भूमि क्रय" },
    { key: "business", label: "व्यापार / नया कार्य" },
    { key: "travel", label: "यात्रा / प्रस्थान" }
];

// Entries keyed by YYYY-MM-DD override the computed values for that date.
export const CUSTOM_PANCHANG_OVERRIDES: Record<string, Partial<PanchangData>> = {};

export const TITHIS = [
    "प्रतिपदा", "द्वितीया", "तृतीया", "चतुर्थी", "पंचमी", "षष्ठी", "सप्तमी",
    "अष्टमी", "नवमी", "दशमी", "एकादशी", "द्वादशी", "त्रयोदशी", "चतुर्दशी", "पूर्णिमा / अमावस्या"
];

export const NAKSHATRAS = [
    "अश्विनी", "भरणी", "कृत्तिका", "रोहिणी", "मृगशिरा", "आर्द्रा", "पुनर्वसु",
    "पुष्य", "अश्लेषा", "मघा", "पूर्वा फाल्गुनी", "उत्तरा फाल्गुनी", "हस्त", "चित्रा",
    "स्वाती", "विशाखा", "अनुराधा", "ज्येष्ठा", "मूल", "पूर्वाषाढ़ा", "उत्तराषाढ़ा",
    "श्रवण", "धनिष्ठा", "शतभिषा", "पूर्व भाद्रपद", "उत्तर भाद्रपद", "रेवती"
];

export const YOGAS = [
    "विष्कम्भ", "प्रीति", "आयुष्मान", "सौभाग्य", "शोभन", "अतिगण्ड", "सुकर्मा",
    "धृति", "शूल", "गण्ड", "वृद्धि", "ध्रुव", "व्याघात", "हर्षण", "वज्र",
    "सिद्धि", "व्यतीपात", "वरीयान", "परिघ", "शिव", "सिद्ध", "साध्य", "शुभ",
    "शुक्ल", "ब्रह्म", "ऐन्द्र", "वैधृति"
];

export const KARANAS = ["बव", "बालव", "कौलव", "तैतिल", "गर", "वणिज", "विष्टि (भद्रा)"];

export const MOON_SIGNS = ["मेष", "वृषभ", "मिथुन", "कर्क", "सिंह", "कन्या", "तुला", "वृश्चिक", "धनु", "मकर", "कुंभ", "मीन"];

// वार के अनुसार राहुकाल, यमगण्ड और गुलिक काल (6:00 AM सूर्योदय आधार पर सामान्य मान)
export const DAY_KALS: Record<number, DayKal> = {
    0: { rahu: "04:30 PM - 06:00 PM", yam: "12:00 PM - 01:30 PM", gulik: "03:00 PM - 04:30 PM" }, // रविवार
    1: { rahu: "07:30 AM - 09:00 AM", yam: "10:30 AM - 12:00 PM", gulik: "01:30 PM - 03:00 PM" }, // सोमवार
    2: { rahu: "03:00 PM - 04:30 PM", yam: "09:00 AM - 10:30 AM", gulik: "12:00 PM - 01:30 PM" }, // मंगलवार
    3: { rahu: "12:00 PM - 01:30 PM", yam: "07:30 AM - 09:00 AM", gulik: "10:30 AM - 12:00 PM" }, // बुधवार
    4: { rahu: "01:30 PM - 03:00 PM", yam: "06:00 AM - 07:30 AM", gulik: "09:00 AM - 10:30 AM" }, // गुरुवार
    5: { rahu: "10:30 AM - 12:00 PM", yam: "03:00 PM - 04:30 PM", gulik: "07:30 AM - 09:00 AM" }, // शुक्रवार
    6: { rahu: "09:00 AM - 10:30 AM", yam: "01:30 PM - 03:00 PM", gulik: "06:00 AM - 07:30 AM" }  // शनिवार
};

// दिन के 8 चौघड़िया क्रम (0 = रविवार ... 6 = शनिवार)
export const CHOGHADIYA_ORDER: Record<number, string[]> = {
    0: ["उद्वेग", "चर", "लाभ", "अमृत", "काल", "शुभ", "रोग", "उद्वेग"],
    1: ["अमृत", "काल", "शुभ", "रोग", "उद्वेग", "चर", "लाभ", "अमृत"],
    2: ["रोग", "उद्वेग", "चर", "लाभ", "अमृत", "काल", "शुभ", "रोग"],
    3: ["लाभ", "अमृत", "काल", "शुभ", "रोग", "उद्वेग", "चर", "लाभ"],
    4: ["शुभ", "रोग", "उद्वेग", "चर", "लाभ", "अमृत", "काल", "शुभ"],
    5: ["चर", "लाभ", "अमृत", "काल", "शुभ", "रोग", "उद्वेग", "चर"],
    6: ["काल", "शुभ", "रोग", "उद्वेग", "चर", "लाभ", "अमृत", "काल"]
};

export const CHOGHADIYA_SLOTS = [
    "06:00 AM - 07:30 AM",
    "07:30 AM - 09:00 AM",
    "09:00 AM - 10:30 AM",
    "10:30 AM - 12:00 PM",
    "12:00 PM - 01:30 PM",
    "01:30 PM - 03:00 PM",
    "03:00 PM - 04:30 PM",
    "04:30 PM - 06:00 PM"
];

export const MUHURT_GUIDES: Record<MuhurtActivityKey, MuhurtGuide> = {
    grihapravesh: {
        title: "गृह प्रवेश मुहूर्त मार्गदर्शन",
        goodDays: "सोमवार, बुधवार, गुरुवार और शुक्रवार सामान्यतः शुभ माने जाते हैं।",
        tips: "नए घर में प्रवेश से पूर्व वास्तु शांति, गणेश पूजन, कलश स्थापना और दुग्ध उबालने की विधि शास्त्र-सम्मत ढंग से करें। राहुकाल और भद्रा/खरमास/अस्त काल का ध्यान अवश्य रखें।"
    },
    vivah: {
        title: "विवाह एवं मांगलिक कार्य मुहूर्त मार्गदर्शन",
        goodDays: "विवाह के लिए वर-वधू की जन्मपत्रिका, ग्रह-मैत्री, तारा-बल और पंचांग शुद्धि सबसे महत्वपूर्ण होती है।",
        tips: "सामान्य पंचांग के साथ-साथ दोनों पक्षों की कुंडली मिलान और स्थानीय पंचांग के अनुसार शुभ लग्न चुनना आवश्यक है।"
    },
    vehicle: {
        title: "वाहन एवं भूमि क्रय मुहूर्त मार्गदर्शन",
        goodDays: "बुधवार, गुरुवार, शुक्रवार और रविवार को वाहन/स्थायी संपत्ति से जुड़े कार्यों के लिए अनुकूल माना जाता है।",
        tips: "राहुकाल और यमगण्ड को टालते हुए अभिजीत मुहूर्त या शुभ चौघड़िया (अमृत/लाभ/शुभ) में अनुबंध या डिलीवरी लेना व्यावहारिक रूप से सुविधाजनक रहता है।"
    },
    business: {
        title: "व्यापार शुभारंभ एवं नया कार्य मार्गदर्शन",
        goodDays: "बुधवार (व्यापार/लेखा), गुरुवार (ज्ञान/परामर्श/संस्था) और शुक्रवार (सौंदर्य/कला/आतिथ्य) विशेष रूप से अनुकूल माने जाते हैं।",
        tips: "नया कार्य शुरू करने से पहले गणेश वंदना, संकल्प और स्पष्ट योजना के साथ शुभ समय चुनें।"
    },
    travel: {
        title: "यात्रा एवं प्रस्थान मुहूर्त मार्गदर्शन",
        goodDays: "यात्रा निकलने से पहले राहुकाल और दिशाशूल का संज्ञान रखना चाहिए।",
        tips: "अभिजीत मुहूर्त या अमृत/चर/लाभ चौघड़िया में प्रस्थान करना उत्तम रहता है; जल या इष्ट स्मरण के साथ यात्रा शुरू करें।"
    }
};

export function formatISODate(dateObj: Date): string {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    const d = String(dateObj.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

export function formatLongDate(dateObj: Date, locale: string): string {
    return new Intl.DateTimeFormat(locale, { weekday: "long", day: "2-digit", month: "long", year: "numeric" }).format(dateObj);
}

export type PanchangOverrides = Record<string, Partial<PanchangData>>;

const OVERRIDE_TEXT_KEYS = [
    "tithi", "paksha", "nakshatra", "yoga", "karana", "moonSign", "sunrise", "sunset",
    "moonrise", "moonset", "abhijit", "amrit", "rahu", "yam", "gulik"
] as const;

/** Keeps only the known fields from an admin-entered JSON object; anything else is ignored. */
export function sanitizeOverride(raw: unknown): Partial<PanchangData> {
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return {};
    const source = raw as Record<string, unknown>;
    const out: Partial<PanchangData> = {};
    for (const key of OVERRIDE_TEXT_KEYS) {
        const value = source[key];
        if (typeof value === "string" && value.trim()) out[key] = value.trim().slice(0, 120);
    }
    for (const key of ["vikramSamvat", "shakaSamvat"] as const) {
        const value = source[key];
        if (typeof value === "number" && Number.isFinite(value)) out[key] = value;
    }
    return out;
}

export function computePanchangData(dateObj: Date, overrides: PanchangOverrides = CUSTOM_PANCHANG_OVERRIDES): PanchangData {
    const iso = formatISODate(dateObj);
    const dayOfWeek = dateObj.getDay();
    const startOfYear = new Date(dateObj.getFullYear(), 0, 1);
    const dayOfYear = Math.floor((dateObj.getTime() - startOfYear.getTime()) / 86400000);

    // Lunar cycle approximation from known new moon reference (Jan 18, 2026)
    const refNewMoon = new Date(2026, 0, 18);
    const synodicMonth = 29.53058867;
    const daysSinceRef = (dateObj.getTime() - refNewMoon.getTime()) / 86400000;
    const lunarAge = ((daysSinceRef % synodicMonth) + synodicMonth) % synodicMonth;
    const tithiIndex = Math.min(14, Math.floor((lunarAge / synodicMonth) * 30) % 15);
    const paksha = lunarAge < synodicMonth / 2 ? "शुक्ल पक्ष" : "कृष्ण पक्ष";

    const nakshatraIndex = ((dayOfYear * 1 + dayOfWeek * 3) % NAKSHATRAS.length + NAKSHATRAS.length) % NAKSHATRAS.length;
    const yogaIndex = ((dayOfYear * 2 + dayOfWeek) % YOGAS.length + YOGAS.length) % YOGAS.length;
    const karanaIndex = ((dayOfYear + dayOfWeek * 2) % KARANAS.length + KARANAS.length) % KARANAS.length;
    const moonSignIndex = Math.floor((lunarAge / synodicMonth) * 12 + dayOfYear) % MOON_SIGNS.length;

    // विक्रम संवत् और शक संवत् का सामान्य सन्निकटन
    const vikramSamvat = dateObj.getMonth() >= 3 ? dateObj.getFullYear() + 57 : dateObj.getFullYear() + 56;
    const shakaSamvat = dateObj.getMonth() >= 2 ? dateObj.getFullYear() - 78 : dateObj.getFullYear() - 79;

    // मौसमी सूर्योदय/सूर्यास्त का सामान्य अनुमान
    const isWinter = dateObj.getMonth() >= 10 || dateObj.getMonth() <= 1;
    const sunrise = isWinter ? "06:45 AM" : "06:05 AM";
    const sunset = isWinter ? "05:35 PM" : "06:35 PM";
    const moonrise = `${String(7 + (dayOfYear % 12)).padStart(2, "0")}:${String((dayOfYear * 7) % 60).padStart(2, "0")} ${lunarAge < 15 ? "AM" : "PM"}`;
    const moonset = `${String(6 + ((dayOfYear + 5) % 12)).padStart(2, "0")}:${String((dayOfYear * 11) % 60).padStart(2, "0")} ${lunarAge < 15 ? "PM" : "AM"}`;

    const kal = DAY_KALS[dayOfWeek];
    const baseData: PanchangData = {
        tithi: TITHIS[tithiIndex],
        paksha,
        nakshatra: NAKSHATRAS[nakshatraIndex],
        yoga: YOGAS[yogaIndex],
        karana: KARANAS[karanaIndex],
        moonSign: MOON_SIGNS[moonSignIndex],
        vikramSamvat,
        shakaSamvat,
        sunrise,
        sunset,
        moonrise,
        moonset,
        abhijit: "11:55 AM - 12:45 PM",
        amrit: "09:15 AM - 10:45 AM",
        rahu: kal.rahu,
        yam: kal.yam,
        gulik: kal.gulik
    };

    return { ...baseData, ...(overrides[iso] || {}) };
}

export function getChoghadiyaRows(dayOfWeek: number): ChoghadiyaRow[] {
    const order = CHOGHADIYA_ORDER[dayOfWeek];
    return CHOGHADIYA_SLOTS.map((slot, idx): ChoghadiyaRow => {
        const name = order[idx];
        if (["अमृत", "शुभ", "लाभ"].includes(name)) return { slot, name, tone: "good", note: "शुभ / अनुकूल" };
        if (name === "चर") return { slot, name, tone: "neutral", note: "यात्रा / गतिशील कार्य" };
        return { slot, name, tone: "bad", note: "नया कार्य टालें" };
    });
}
