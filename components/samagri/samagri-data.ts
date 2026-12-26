// Samagri kit catalogue. Plain module (no "use client") so the page and the server read the same ids and prices.
// `id` is the stable cart and booking key; `pricePaise` is the authoritative price in paise (INR x 100).

export type SamagriKit = {
    id: string;
    no: number;
    img: string;
    alt: string;
    tag: string;
    name: string;
    desc: string;
    pricePaise: number;
};

export const SAMAGRI_KITS: SamagriKit[] = [
    {
        id: "samagri-hawan-kit",
        no: 1,
        img: "hawan-kit.jpg",
        alt: "संपूर्ण हवन किट",
        tag: "हवन एवं यज्ञ",
        name: "संपूर्ण हवन किट",
        desc: "108 जड़ी-बूटियों वाली शुद्ध हवन सामग्री, नवग्रह समिधा, शुद्ध घी, जौ, तिल और गौ-कंडे।",
        pricePaise: 110000
    },
    {
        id: "samagri-grihapravesh-kit",
        no: 2,
        img: "grihapravesh-kit.jpg",
        alt: "गृह प्रवेश महा-किट",
        tag: "गृह एवं वास्तु",
        name: "गृह प्रवेश महा-किट",
        desc: "तांबे का कलश, नवधान्य, रोली, सुपारी, गंगाजल, आम्रपल्लव व 45+ संपूर्ण पूजन सामग्रियां।",
        pricePaise: 250000
    },
    {
        id: "samagri-nityapuja-kit",
        no: 3,
        img: "nityapuja-kit.jpg",
        alt: "नित्य पूजा बॉक्स",
        tag: "दैनिक पूजन",
        name: "नित्य पूजा बॉक्स",
        desc: "रोज़ाना की पूजा हेतु शुद्ध भीमसेनी कपूर, चंदन टीका, कुमकुम, कलावा, धूप और रुई बत्ती।",
        pricePaise: 50000
    },
    {
        id: "samagri-satyanarayanpuja-kit",
        no: 4,
        img: "satyanarayanpuja-kit.jpg",
        alt: "सत्यनारायण पूजा किट",
        tag: "कथा एवं व्रत",
        name: "श्री सत्यनारायण पूजा किट",
        desc: "कथा पुस्तक, पीला वस्त्र, पंचामृत पात्र, हल्दी, सुपारी, शहद, इत्र और हवन सामग्री सहित।",
        pricePaise: 95000
    },
    {
        id: "samagri-rudravishek-kit",
        no: 5,
        img: "rudravishek-kit.jpg",
        alt: "रुद्राभिषेक सामग्री किट",
        tag: "शिव अनुष्ठान",
        name: "रुद्राभिषेक सामग्री किट",
        desc: "भस्म, रुद्राक्ष, शहद, गंगाजल, अष्टगंध, काले तिल, जनेऊ और अभिषेक की 35 वस्तुएं।",
        pricePaise: 125000
    },
    {
        id: "samagri-vivahsanskar-kit",
        no: 6,
        img: "vivahsanskar-kit.jpg",
        alt: "विवाह संस्कार किट",
        tag: "विवाह संस्कार",
        name: "संपूर्ण विवाह संस्कार किट",
        desc: "गठबंधन वस्त्र, सिंदूरदान, लाजा (खील), मधुर्क, हल्दी, कलश एवं सप्तपदी पूजन सामग्री।",
        pricePaise: 350000
    },
    {
        id: "samagri-namakaran-kit",
        no: 7,
        img: "namakaran-kit.jpg",
        alt: "नामकरण एवं अन्नप्राशन किट",
        tag: "शिशु संस्कार",
        name: "नामकरण एवं अन्नप्राशन किट",
        desc: "चांदी/कांस्य कटोरी-चम्मच, शहद, गोरोचन, रक्षा सूत्र, कलश एवं बाल संस्कार सामग्री।",
        pricePaise: 140000
    },
    {
        id: "samagri-navgrah-kit",
        no: 8,
        img: "navgrah-kit.jpg",
        alt: "नवग्रह एवं वास्तु शांति किट",
        tag: "ग्रह शांति",
        name: "नवग्रह एवं वास्तु शांति किट",
        desc: "नवग्रह वस्त्र, नौ प्रकार की समिधा, सप्तमृत्तिका, सर्वोषधि और ग्रह शांति हवन द्रव्य।",
        pricePaise: 180000
    },
    {
        id: "samagri-pitrikarma-kit",
        no: 9,
        img: "pitrikarma-kit.jpg",
        alt: "पितृ श्राद्ध एवं तर्पण किट",
        tag: "पितृ कर्म",
        name: "पितृ श्राद्ध एवं तर्पण किट",
        desc: "कुशा, पवित्री, जौ, काले तिल, जनेऊ, सफेद वस्त्र, चंदन एवं तर्पण-पिंडदान सामग्री।",
        pricePaise: 85000
    },
    {
        id: "samagri-dipawalinavratri-kit",
        no: 10,
        img: "dipawalinavratri-kit.jpg",
        alt: "दीपावली एवं नवरात्रि विशेष थाली",
        tag: "पर्व एवं उत्सव",
        name: "दीपावली एवं नवरात्रि विशेष किट",
        desc: "कमलगट्टा, गोमती चक्र, कौड़ी, अखंड ज्योत दीपक, लाल चुनरी, खील-बताशे व धूप।",
        pricePaise: 150000
    }
];
