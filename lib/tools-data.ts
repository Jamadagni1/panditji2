import { WHATSAPP_NUMBER } from "@/lib/utils";

export const formatRupees = (amount: number): string => `₹ ${amount.toLocaleString("en-IN")}`;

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

export function buildChecklistShareMessage(key: ChecklistPujaKey): string {
    const pujaName = CHECKLIST_PUJA_OPTIONS.find((o) => o.value === key)?.label ?? "";
    const items = CHECKLIST_DATA[key].home.map((it, i) => `${i + 1}. ${it}`).join("\n");
    return `नमस्ते! *${pujaName}* के लिए घर पर ये ताज़ा सामान लाना है:\n\n${items}\n\n(बाकी पूजा सामग्री Panditji Seva की किट में आएगी)`;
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