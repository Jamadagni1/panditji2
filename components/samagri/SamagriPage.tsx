"use client";
import Link from "@/components/LocalLink";
import Reveal from "@/components/Reveal";
import SubNavbar from "@/components/SubNavbar";
import { useLang } from "@/lib/lang";
import { Lang, Tr, localeOf } from "@/lib/i18n/config";
import SiteImage from "@/components/gallery/SiteImage";
import { WHATSAPP_NUMBER } from "@/lib/utils";

const SAMAGRI_ITEMS = [
    {
        no: 1,
        img: "hawan-kit.jpg",
        alt: "संपूर्ण हवन किट",
        tag: "हवन एवं यज्ञ",
        name: "संपूर्ण हवन किट",
        desc: "108 जड़ी-बूटियों वाली शुद्ध हवन सामग्री, नवग्रह समिधा, शुद्ध घी, जौ, तिल और गौ-कंडे।",
        price: "1,100"
    },
    {
        no: 2,
        img: "grihapravesh-kit.jpg",
        alt: "गृह प्रवेश महा-किट",
        tag: "गृह एवं वास्तु",
        name: "गृह प्रवेश महा-किट",
        desc: "तांबे का कलश, नवधान्य, रोली, सुपारी, गंगाजल, आम्रपल्लव व 45+ संपूर्ण पूजन सामग्रियां।",
        price: "2,500"
    },
    {
        no: 3,
        img: "nityapuja-kit.jpg",
        alt: "नित्य पूजा बॉक्स",
        tag: "दैनिक पूजन",
        name: "नित्य पूजा बॉक्स",
        desc: "रोज़ाना की पूजा हेतु शुद्ध भीमसेनी कपूर, चंदन टीका, कुमकुम, कलावा, धूप और रुई बत्ती।",
        price: "500"
    },
    {
        no: 4,
        img: "satyanarayanpuja-kit.jpg",
        alt: "सत्यनारायण पूजा किट",
        tag: "कथा एवं व्रत",
        name: "श्री सत्यनारायण पूजा किट",
        desc: "कथा पुस्तक, पीला वस्त्र, पंचामृत पात्र, हल्दी, सुपारी, शहद, इत्र और हवन सामग्री सहित।",
        price: "950"
    },
    {
        no: 5,
        img: "rudravishek-kit.jpg",
        alt: "रुद्राभिषेक सामग्री किट",
        tag: "शिव अनुष्ठान",
        name: "रुद्राभिषेक सामग्री किट",
        desc: "भस्म, रुद्राक्ष, शहद, गंगाजल, अष्टगंध, काले तिल, जनेऊ और अभिषेक की 35 वस्तुएं।",
        price: "1,250"
    },
    {
        no: 6,
        img: "vivahsanskar-kit.jpg",
        alt: "विवाह संस्कार किट",
        tag: "विवाह संस्कार",
        name: "संपूर्ण विवाह संस्कार किट",
        desc: "गठबंधन वस्त्र, सिंदूरदान, लाजा (खील), मधुर्क, हल्दी, कलश एवं सप्तपदी पूजन सामग्री।",
        price: "3,500"
    },
    {
        no: 7,
        img: "namakaran-kit.jpg",
        alt: "नामकरण एवं अन्नप्राशन किट",
        tag: "शिशु संस्कार",
        name: "नामकरण एवं अन्नप्राशन किट",
        desc: "चांदी/कांस्य कटोरी-चम्मच, शहद, गोरोचन, रक्षा सूत्र, कलश एवं बाल संस्कार सामग्री।",
        price: "1,400"
    },
    {
        no: 8,
        img: "navgrah-kit.jpg",
        alt: "नवग्रह एवं वास्तु शांति किट",
        tag: "ग्रह शांति",
        name: "नवग्रह एवं वास्तु शांति किट",
        desc: "नवग्रह वस्त्र, नौ प्रकार की समिधा, सप्तमृत्तिका, सर्वोषधि और ग्रह शांति हवन द्रव्य।",
        price: "1,800"
    },
    {
        no: 9,
        img: "pitrikarma-kit.jpg",
        alt: "पितृ श्राद्ध एवं तर्पण किट",
        tag: "पितृ कर्म",
        name: "पितृ श्राद्ध एवं तर्पण किट",
        desc: "कुशा, पवित्री, जौ, काले तिल, जनेऊ, सफेद वस्त्र, चंदन एवं तर्पण-पिंडदान सामग्री।",
        price: "850"
    },
    {
        no: 10,
        img: "dipawalinavratri-kit.jpg",
        alt: "दीपावली एवं नवरात्रि विशेष थाली",
        tag: "पर्व एवं उत्सव",
        name: "दीपावली एवं नवरात्रि विशेष किट",
        desc: "कमलगट्टा, गोमती चक्र, कौड़ी, अखंड ज्योत दीपक, लाल चुनरी, खील-बताशे व धूप।",
        price: "1,500"
    }
];

const formatPrice = (lang: Lang, price: string) => new Intl.NumberFormat(localeOf(lang)).format(Number(price.replace(/,/g, "")));

function orderSamagri(tr: Tr, lang: Lang, item: (typeof SAMAGRI_ITEMS)[number]) {
    let msg = tr('नमस्ते! मुझे "{item}" (₹ {price}) ऑर्डर करनी है। कृपया उपलब्धता बताएं।', {
        item: tr(item.name),
        price: formatPrice(lang, item.price)
    });
    if (lang !== "en") {
        const kit = item.img.replace("-kit.jpg", "");
        msg += `\n\n---\nEnglish summary: Samagri order, kit no. ${item.no} (${kit}), price INR ${item.price}. Please confirm availability.`;
    }
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
}

export default function SamagriPage() {
    const { lang, tr } = useLang();
    return (
        <div className="samagri-page">
            <Reveal />
            <SubNavbar>
                <li><Link className="nav-link" href="/gallery"><i className="fas fa-images"></i> {tr("इमेज गैलरी")}</Link></li>
                <li><Link className="nav-link" href="/"><i className="fas fa-arrow-left"></i> {tr("होम वापस जाएं")}</Link></li>
            </SubNavbar>

            <section className="section" style={{ paddingTop: "140px", minHeight: "100vh" }}>
                <div className="container">
                    <div className="section-header">
                        <h1 className="section-title">{tr("शुद्ध")} <span style={{ color: "var(--accent)" }}>{tr("पूजा सामग्री")}</span></h1>
                        <p className="section-subtitle">{tr("बाज़ार की मिलावट से दूर, वैदिक ग्रंथों के अनुसार तैयार की गई 100% शुद्ध और संपूर्ण 10 प्रकार की पूजा सामग्री किट्स सीधे आपके घर।")}</p>
                    </div>

                    <div className="samagri-grid">
                        {SAMAGRI_ITEMS.map((item) => (
                            <div key={item.no} className="pandit-card samagri-card">
                                <SiteImage imgKey={item.img} alt={tr(item.alt)} className="samagri-img" />
                                <div className="samagri-body">
                                    <span className="puja-tag">{tr(item.tag)}</span>
                                    <h3>{`${new Intl.NumberFormat(localeOf(lang)).format(item.no)}. ${tr(item.name)}`}</h3>
                                    <p>{tr(item.desc)}</p>
                                    <div className="samagri-price">₹ {formatPrice(lang, item.price)}</div>
                                    <button
                                        type="button"
                                        className="book-btn shimmer samagri-btn"
                                        onClick={() => orderSamagri(tr, lang, item)}
                                    >
                                        <i className="fab fa-whatsapp"></i> {tr("अभी ऑर्डर करें")}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>
        </div>
    );
}
