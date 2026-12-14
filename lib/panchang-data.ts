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

export const HINDI_DAYS = ["रविवार", "सोमवार", "मंगलवार", "बुधवार", "गुरुवार", "शुक्रवार", "शनिवार"];
export const HINDI_MONTHS = ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];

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