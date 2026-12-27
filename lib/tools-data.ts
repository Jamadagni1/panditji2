import { WHATSAPP_NUMBER } from "@/lib/utils";
import { Lang, Tr, localeOf } from "@/lib/i18n/config";

export const formatRupees = (amount: number, locale = "en-IN"): string => `₹ ${amount.toLocaleString(locale)}`;

export function whatsappShareLink(text: string): string {
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function whatsappBookingLink(text: string): string {
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

// ---------- 1. Ghar ki taiyari checklist ----------

export type ChecklistPujaKey = "grihapravesh" | "satyanarayan" | "hawan";

export const CHECKLIST_PUJA_OPTIONS: { value: ChecklistPujaKey; label: string }[] = [
    { value: "grihapravesh", label: "गृह प्रवेश पूजा" },
    { value: "satyanarayan", label: "श्री सत्यनारायण कथा" },
    { value: "hawan", label: "संपूर्ण हवन / यज्ञ" }
];

export const CHECKLIST_DATA: Record<ChecklistPujaKey, { kit: string[]; home: string[] }> = {
    grihapravesh: {
        kit: ["तांबे का कलश", "रोली, मोली, हल्दी, अक्षत", "हवन सामग्री व समिधा", "नवग्रह वस्त्र व सुपारी", "गंगाजल व कपूर"],
        home: ["ताज़ा दूध (उबालने हेतु)", "आम के पत्ते (तोरण के लिए)", "ताज़े फूल और 2 माला", "5 प्रकार के फल व मिठाई", "लकड़ी की चौकी व 2 आसन"]
    },
    satyanarayan: {
        kit: ["कथा पुस्तक", "पीला वस्त्र व जनेऊ", "शहद, घी, इत्र, धूप", "सुपारी, लौंग, इलायची", "रोली, चंदन, कुमकुम"],
        home: ["कच्चा दूध, दही, तुलसी दल (पंचामृत हेतु)", "आटे की पंजीरी / सूजी का हलवा", "केले के पत्ते या ताज़े फल", "ताज़े फूल व दीपक", "लोटा और थाली"]
    },
    hawan: {
        kit: ["108 जड़ी-बूटी हवन सामग्री", "शुद्ध देसी घी", "जौ, काले तिल, गूगल", "नवग्रह समिधा व गौ-कंडे", "कपूर व माचिस"],
        home: ["हवन कुंड (यदि घर में हो)", "ताज़े फूल व फल", "जल का लोटा व आचमनी", "बैठने के लिए आसन", "प्रसाद हेतु मिठाई"]
    }
};

export function buildChecklistShareMessage(key: ChecklistPujaKey, tr: Tr): string {
    const pujaName = CHECKLIST_PUJA_OPTIONS.find((o) => o.value === key)?.label ?? "";
    const items = CHECKLIST_DATA[key].home.map((it, i) => `${i + 1}. ${tr(it)}`).join("\n");
    return `${tr("नमस्ते! *{puja}* के लिए घर पर ये ताज़ा सामान लाना है:", { puja: tr(pujaName) })}\n\n${items}\n\n${tr("(बाकी पूजा सामग्री Panditji Seva की किट में आएगी)")}`;
}

// ---------- 2. Budget calculator ----------

export interface BudgetValues {
    puja: string;
    pandits: string;
    samagri: string;
}

export const CALC_PUJA_OPTIONS: { value: string; label: string }[] = [
    { value: "2100", label: "सत्यनारायण कथा (₹ 2,100)" },
    { value: "3100", label: "गृह प्रवेश पूजा (₹ 3,100)" },
    { value: "2500", label: "रुद्राभिषेक (₹ 2,500)" },
    { value: "5100", label: "नवग्रह शांति एवं हवन (₹ 5,100)" }
];

export const CALC_PANDIT_OPTIONS: { value: string; label: string; extra: number }[] = [
    { value: "1", label: "1 पंडित जी", extra: 0 },
    { value: "2", label: "2 पंडित जी (+₹ 1,500)", extra: 1500 },
    { value: "5", label: "5 पंडित जी (+₹ 6,000)", extra: 6000 }
];

export const CALC_SAMAGRI_OPTIONS: { value: string; label: string }[] = [
    { value: "1100", label: "हाँ, संपूर्ण शुद्ध किट (+₹ 1,100)" },
    { value: "0", label: "नहीं, सामग्री हम खुद लाएंगे (₹ 0)" }
];

export const DEFAULT_BUDGET: BudgetValues = { puja: "2100", pandits: "1", samagri: "1100" };

/** Parses a select value into a non-negative amount; anything invalid counts as 0. */
const toAmount = (value: string): number => {
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? n : 0;
};

export function calculateBudgetTotal(values: BudgetValues): number {
    const extra = CALC_PANDIT_OPTIONS.find((o) => o.value === values.pandits)?.extra ?? 0;
    return toAmount(values.puja) + extra + toAmount(values.samagri);
}

// English names for the team summary added to non-English WhatsApp messages.
const CALC_PUJA_EN: Record<string, string> = {
    "2100": "Satyanarayan Katha",
    "3100": "Griha Pravesh Puja",
    "2500": "Rudrabhishek",
    "5100": "Navagraha Shanti and Havan"
};

export function buildBudgetBookingMessage(
    values: BudgetValues,
    tr: Tr,
    lang: Lang,
    pujaOptions: { value: string; label: string }[] = CALC_PUJA_OPTIONS
): string {
    const pujaText = pujaOptions.find((o) => o.value === values.puja)?.label ?? "";
    const withKit = values.samagri !== "0";
    const total = calculateBudgetTotal(values);
    let msg = [
        tr("नमस्ते! मुझे पूजा बुक करनी है:"),
        `• ${tr("पूजा")}: ${tr(pujaText)}`,
        `• ${tr("पंडित जी")}: ${Number(values.pandits).toLocaleString(localeOf(lang))}`,
        `• ${tr("सामग्री किट")}: ${withKit ? tr("हाँ") : tr("नहीं")}`,
        `• ${tr("कुल बजट")}: ${formatRupees(total, localeOf(lang))}`
    ].join("\n");
    if (lang !== "en") {
        msg += `\n\n[English] Puja booking\nPuja: ${CALC_PUJA_EN[values.puja] ?? pujaText}\nPandits: ${values.pandits}\nSamagri kit: ${withKit ? "yes" : "no"}\nTotal: ${formatRupees(total)}`;
    }
    return msg;
}

// ---------- 3. Sankalp generator ----------

export type SankalpKey =
    | "name"
    | "gotra"
    | "puja"
    | "city"
    | "place"
    | "samvatsara"
    | "ayana"
    | "ritu"
    | "masa"
    | "paksha"
    | "tithi"
    | "vasara"
    | "nakshatra"
    | "yoga"
    | "karana";

export type SankalpValues = Record<SankalpKey, string>;

export const SANKALP_FIELDS: { key: SankalpKey; label: string; placeholder: string }[] = [
    { key: "name", label: "यजमान का नाम", placeholder: "जैसे: ओम् कुमार" },
    { key: "gotra", label: "गोत्र (खाली छोड़ने पर कश्यप गोत्र)", placeholder: "जैसे: भारद्वाज या खाली छोड़ें" },
    { key: "puja", label: "पूजा / यज्ञ / पाठ / कथा", placeholder: "जैसे: गृह प्रवेश" },
    { key: "city", label: "नगर / शहर (________ नगरे)", placeholder: "जैसे: हैदराबाद" },
    { key: "place", label: "स्थान / क्षेत्र / मोहल्ला (________ स्थाने)", placeholder: "जैसे: कोंडापुर" },
    { key: "samvatsara", label: "संवत्सर (________ नाम संवत्सरे)", placeholder: "जैसे: सिद्धार्थ / पिंगल" },
    { key: "ayana", label: "अयन (________ अयने)", placeholder: "जैसे: उत्तरायण / दक्षिणायन" },
    { key: "ritu", label: "ऋतु (________ ऋतौ)", placeholder: "जैसे: हेमन्त / शिशिर / वसन्त" },
    { key: "masa", label: "मास (________ मासे)", placeholder: "जैसे: मार्गशीर्ष / पौष" },
    { key: "paksha", label: "पक्ष (________ पक्षे)", placeholder: "जैसे: शुक्ल / कृष्ण" },
    { key: "tithi", label: "तिथि (________ तिथौ)", placeholder: "जैसे: पंचमी / एकादशी" },
    { key: "vasara", label: "वार (________ वासरे)", placeholder: "जैसे: बुध / गुरु / शुक्र" },
    { key: "nakshatra", label: "नक्षत्र (________ नक्षत्रे)", placeholder: "जैसे: रोहिणी / पुष्य" },
    { key: "yoga", label: "योग (________ योगे)", placeholder: "जैसे: प्रीति / आयुष्मान" },
    { key: "karana", label: "करण (________ करणे)", placeholder: "जैसे: बव / बालव" }
];

export const EMPTY_SANKALP: SankalpValues = Object.fromEntries(
    SANKALP_FIELDS.map((f) => [f.key, ""])
) as SankalpValues;

// ---------- 4. Live puja companion ----------

export type CompanionKey = "grihapravesh" | "satyanarayan";

export const COMPANION_OPTIONS: { value: CompanionKey; label: string }[] = [
    { value: "grihapravesh", label: "गृह प्रवेश के मुख्य चरण" },
    { value: "satyanarayan", label: "सत्यनारायण पूजा के मुख्य चरण" }
];

export const COMPANION_DATA: Record<CompanionKey, { step: string; meaning: string }[]> = {
    grihapravesh: [
        { step: "1. द्वार पूजन एवं कलश प्रवेश", meaning: "घर के मुख्य द्वार पर मंगल चिह्न बनाकर सकारात्मक ऊर्जा और समृद्धि का स्वागत किया जाता है।" },
        { step: "2. गणेश एवं गौरी पूजन", meaning: "नए घर में किसी भी बाधा को दूर करने और शुभ शुरुआत के लिए प्रथम पूज्य गणेश जी का आह्वान होता है।" },
        { step: "3. वास्तु एवं नवग्रह शांति", meaning: "घर की सभी दिशाओं और ग्रहों के संतुलन के लिए प्रार्थना की जाती है ताकि परिवार में शांति बनी रहे।" },
        { step: "4. हवन एवं पूर्णाहुति", meaning: "औषधीय जड़ी-बूटियों की आहुति से घर का वातावरण शुद्ध और कीटाणु-मुक्त होता है।" }
    ],
    satyanarayan: [
        { step: "1. संकल्प एवं कलश स्थापना", meaning: "सत्य और धर्म के मार्ग पर चलने का संकल्प लेकर कलश में सभी तीर्थों का आह्वान किया जाता है।" },
        { step: "2. श्री विष्णु पूजन", meaning: "भगवान सत्यनारायण को पंचामृत, तुलसी और पुष्प अर्पित कर कृतज्ञता व्यक्त की जाती है।" },
        { step: "3. पाँच अध्यायों की कथा", meaning: "ये कथाएँ सिखाती हैं कि सत्य का पालन, विनम्रता और प्रसाद का सम्मान जीवन में सुख लाता है।" },
        { step: "4. आरती एवं प्रसाद वितरण", meaning: "सबके साथ मिलकर प्रसाद ग्रहण करने से परिवार और समाज में प्रेम बढ़ता है।" }
    ]
};

// ---------- 6. Shastra Q&A ----------

export const QA_DATA: { q: string; a: string }[] = [
    { q: "यदि अपना गोत्र न पता हो तो पूजा में क्या बोलें?", a: "शास्त्रों के अनुसार यदि गोत्र ज्ञात न हो तो 'कश्यप गोत्र' बोलना चाहिए, क्योंकि कश्यप ऋषि को समस्त जीवों का आदि पिता माना गया है।" },
    { q: "घर में मंदिर किस दिशा में होना चाहिए?", a: "ईशान कोण (उत्तर-पूर्व / North-East) सबसे उत्तम है। यदि स्थान न हो तो पूर्व या उत्तर दिशा की ओर मुख करके पूजा की जा सकती है।" },
    { q: "खंडित (टूटी हुई) मूर्ति का क्या करें?", a: "बिना किसी डर के, खंडित मूर्ति को सम्मानपूर्वक किसी पवित्र नदी में प्रवाहित कर दें या किसी पीपल/बेल के पेड़ के नीचे स्वच्छ स्थान पर रख दें।" },
    { q: "क्या पूजा में महंगे रत्न या बड़े उपाय ज़रूरी होते हैं?", a: "बिल्कुल नहीं। शास्त्रों में शुद्ध भाव, नियमित प्रार्थना और सात्विक आचरण को ही सबसे बड़ा उपाय माना गया है।" }
];
