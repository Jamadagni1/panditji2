export type ShastraCategory = "vedas" | "upanishads" | "itihasa_gita" | "puranas" | "darshana" | "sahitya";
export type ShastraFilter = "all" | ShastraCategory;

export interface ShastraBook {
    id: string;
    cat: ShastraCategory;
    catLabel: string;
    icon: string;
    title: string;
    desc: string;
    structure: string;
    sample: string;
}

export const SHASTRA_FILTERS: { key: ShastraFilter; label: string }[] = [
    { key: "all", label: "सभी" },
    { key: "vedas", label: "वेद व वेदांग" },
    { key: "upanishads", label: "उपनिषद" },
    { key: "itihasa_gita", label: "रामायण, महाभारत व गीता" },
    { key: "puranas", label: "पुराण" },
    { key: "darshana", label: "दर्शन शास्त्र" },
    { key: "sahitya", label: "संस्कृत साहित्य व नीति" }
];

export const SHASTRA_BOOKS: ShastraBook[] = [
    // --- वेद व वेदांग ---
    {
        id: "vedas_four",
        cat: "vedas",
        catLabel: "वेद संहिता",
        icon: "fa-scroll",
        title: "चतुर्वेद (ऋग्वेद, यजुर्वेद, सामवेद, अथर्ववेद)",
        desc: "आदि वैदिक ज्ञान, सूक्त, यज्ञ-प्रयोग, साम-गान और जीवन-विद्या का मूल आधार।",
        structure: "ऋग्वेद (सूक्त व देवस्तुति), शुक्ल/कृष्ण यजुर्वेद (यज्ञ-कर्म व मंत्र), सामवेद (संगीत व उपासना), अथर्ववेद (भैषज्य, गृह व लोकविद्या)।",
        sample: "ॐ द्यौः शान्तिरन्तरिक्षं शान्तिः पृथिवी शान्तिरापः शान्तिरोषधयः शान्तिः।"
    },
    {
        id: "vedangas_six",
        cat: "vedas",
        catLabel: "षड् वेदांग",
        icon: "fa-compass-drafting",
        title: "छह वेदांग (शिक्षा, कल्प, व्याकरण, निरुक्त, छन्द, ज्योतिष)",
        desc: "वेदों के शुद्ध उच्चारण, कर्मकांड विधि, भाषा-व्याकरण, शब्द-व्युत्पत्ति, छन्द और काल-गणना के शास्त्र।",
        structure: "1. शिक्षा (उच्चारण) • 2. कल्प (श्रौत/गृह्य/धर्म सूत्र) • 3. व्याकरण (पाणिनीय अष्टाध्यायी परंपरा) • 4. निरुक्त (यास्क) • 5. छन्द (पिंगल) • 6. ज्योतिष (काल व ग्रह गणना)।",
        sample: "छन्दः पादौ तु वेदस्य हस्तौ कल्पोऽथ पठ्यते। ज्योतिषामयनं चक्षुर्निरुक्तं श्रोत्रमुच्यते॥"
    },

    // --- उपनिषद ---
    {
        id: "upanishads_dasha",
        cat: "upanishads",
        catLabel: "दश एवं प्रमुख उपनिषद",
        icon: "fa-om",
        title: "प्रमुख उपनिषद (ईश, केन, कठ, प्रश्न, मुण्डक, माण्डूक्य, तैत्तिरीय, ऐतरेय, छान्दोग्य, बृहदारण्यक)",
        desc: "आत्म-ज्ञान, ब्रह्म-विचार, चेतना की अवस्थाएँ और जीवन के गूढ़ तत्वों का दार्शनिक सार।",
        structure: "परंपरा में 108 उपनिषद माने जाते हैं, जिनमें 'दश उपनिषद' तथा 'श्वेताश्वतर' व 'कौषीतकि' विशेष रूप से अध्ययन किए जाते हैं।",
        sample: "असतो मा सद्गमय । तमसो मा ज्योतिर्गमय । मृत्योर्मा अमृतं गमय ॥"
    },
    {
        id: "upanishads_108",
        cat: "upanishads",
        catLabel: "उपनिषद परंपरा",
        icon: "fa-sun",
        title: "अष्टोत्तरशत (108) उपनिषद कोष",
        desc: "सामान्य, वैष्णव, शैव, शाक्त, योग और संन्यास से जुड़े 108 उपनिषदों का समग्र वर्गीकरण।",
        structure: "मुक्तिकोपनिषद में 108 उपनिषदों की गणना मिलती है; इनमें ध्यान, योग, प्राणायाम और अद्वैत-विशिष्ट तत्व-मीमांसा के ग्रंथ सम्मिलित हैं।",
        sample: "तत्त्वमसि • अहं ब्रह्मास्मि • अयं आत्मा ब्रह्म • प्रज्ञानं ब्रह्म।"
    },