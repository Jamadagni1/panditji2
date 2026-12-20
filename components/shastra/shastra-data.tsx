import { Fragment, type ReactNode } from "react";
import { useLang } from "@/lib/lang";

export type CourseCat = "language" | "ritual" | "philosophy";

export type Course = {
    id: string;
    cat: CourseCat;
    icon: string;
    title: string;
    duration: string;
    level: string;
    mode: string;
    desc: string;
    modules: string[];
};

export const COURSES_DATA: Course[] = [
    {
        id: "sambhashan",
        cat: "language",
        icon: "fa-comments",
        title: "संस्कृत संभाषण (Spoken Sanskrit)",
        duration: "3 माह",
        level: "शुरुआती स्तर",
        mode: "ऑनलाइन लाइव",
        desc: "बिना व्याकरण के बोझ के दैनिक जीवन में सरल और धाराप्रवाह संस्कृत बोलना, समझना और श्लोक उच्चारण का शुद्ध अभ्यास।",
        modules: [
            "दैनिक व्यवहार के वाक्य, परिचय एवं प्रश्नोत्तर अभ्यास",
            "लट्, लृट्, लङ् और लोट् लकारों का व्यावहारिक प्रयोग",
            "विभक्तियों का सहज प्रयोग एवं संभाषण संवाद",
            "सुभाषित, कथा-वाचन और शुद्ध उच्चारण अभ्यास"
        ]
    },
    {
        id: "panini_vyakaran",
        cat: "language",
        icon: "fa-pen-nib",
        title: "पाणिनीय व्याकरण (अष्टाध्यायी पद्धति)",
        duration: "6 माह",
        level: "मध्यम से उच्च",
        mode: "ऑनलाइन / परिसर",
        desc: "महर्षि पाणिनी के सूत्रों का वैज्ञानिक अध्ययन। प्रत्याहार, संधि, समास, तिङन्त, कृदन्त और तद्धित प्रक्रिया की स्पष्ट समझ।",
        modules: [
            "माहेश्वर सूत्र, प्रत्याहार निर्माण और संज्ञा प्रकरण",
            "अच्, हल् और विसर्ग संधि के सूत्र-आधारित नियम",
            "सुबन्त, तिङन्त (धातुरूप) और कारक-विभक्ति विधान",
            "कृदन्त एवं तद्धित प्रत्ययों से शब्द-व्युत्पत्ति प्रक्रिया"
        ]
    },
    {
        id: "karmakanda",
        cat: "ritual",
        icon: "fa-fire",
        title: "कर्मकांड एवं पौरोहित्य प्रशिक्षण",
        duration: "6 माह",
        level: "प्रायोगिक व शास्त्रीय",
        mode: "ऑनलाइन / परिसर",
        desc: "षोडश संस्कार, गृह प्रवेश, रुद्राभिषेक, नवग्रह शांति और हवन-यज्ञ विधि का सस्वर मंत्रोच्चार सहित प्रायोगिक प्रशिक्षण।",
        modules: [
            "स्वस्तिवाचन, पुण्याहवाचन, संकल्प और कलश स्थापना",
            "गणेश, गौरी, नवग्रह और षोडशमातृका पूजन क्रम",
            "हवन कुंड/वेदी निर्माण, समिधा और आहुति विधि",
            "सत्यनारायण कथा, रुद्राभिषेक और प्रमुख संस्कार प्रयोग"
        ]
    },
    {
        id: "jyotish",
        cat: "ritual",
        icon: "fa-star-and-crescent",
        title: "वैदिक ज्योतिष एवं पंचांग गणना",
        duration: "4 माह",
        level: "शुरुआती से मध्यम",
        mode: "ऑनलाइन लाइव",
        desc: "पंचांग के पाँच अंग, मुहूर्त विचार, ग्रह-राशि-नक्षत्र स्वभाव और बिना भय दिखाए शास्त्र-सम्मत कुंडली अध्ययन।",
        modules: [
            "तिथि, वार, नक्षत्र, योग, करण और पंचांग वाचन",
            "12 भाव, 12 राशियाँ और नवग्रहों के कारकत्व",
            "शुभ मुहूर्त चयन एवं प्रमुख दोष-परिहार नियम",
            "व्यावहारिक कुंडली विश्लेषण एवं आचार-आधारित उपाय"
        ]
    },
    {
        id: "vedanta_gita",
        cat: "philosophy",
        icon: "fa-om",
        title: "वेदांत, भगवद्गीता एवं उपनिषद",
        duration: "4 माह",
        level: "सभी जिज्ञासुओं हेतु",
        mode: "ऑनलाइन लाइव",
        desc: "श्रीमद्भगवद्गीता और प्रमुख उपनिषदों (ईश, केन, कठ, मुण्डक, माण्डूक्य) का जीवनोपयोगी और दार्शनिक अध्ययन।",
        modules: [
            "श्रीमद्भगवद्गीता के प्रमुख अध्यायों का श्लोकशः अर्थ",
            "ईशावास्य, केन और कठोपनिषद का तत्व-चिंतन",
            "षड्दर्शन (सांख्य, योग, न्याय, वैशेषिक, मीमांसा, वेदान्त) परिचय",
            "साप्ताहिक प्रश्नोत्तरी एवं जीवन-प्रबंधन संवाद"
        ]
    },
    {
        id: "sahitya_kavya",
        cat: "philosophy",
        icon: "fa-scroll",
        title: "संस्कृत साहित्य, छन्द एवं काव्य",
        duration: "3 माह",
        level: "मध्यम स्तर",
        mode: "ऑनलाइन लाइव",
        desc: "कालिदास, भास, भर्तृहरि और विष्णु शर्मा (पंचतंत्र) की कृतियों के माध्यम से रस, अलंकार और छन्द-शास्त्र का रसास्वादन।",
        modules: [
            "रघुवंश, मेघदूत और अभिज्ञानशाकुन्तलम् के चुनिंदा अंश",
            "नीतिशतक और पंचतंत्र की नीति-कथाओं का वाचन",
            "अनुष्टुप्, इन्द्रवज्रा, वसन्ततिलका, मन्दाक्रान्ता आदि छन्द",
            "प्रमुख शब्दालंकार एवं अर्थालंकार का परिचय"
        ]
    }
];

export type SutraKey = "maheshwara" | "panini" | "mantra";

/** Puts inline markup into the `{name}` slots of a translated sentence, in whatever order the language uses. */
function rich(text: string, nodes: Record<string, ReactNode>): ReactNode {
    return text.split(/\{(\w+)\}/).map((part, i) => <Fragment key={i}>{i % 2 ? nodes[part] : part}</Fragment>);
}

// The sutras, mantra and Sanskrit examples are shown as written; only the explanations are translated.
function MaheshwaraSample() {
    const { tr } = useLang();
    return (
        <>
            <h3 style={{ fontFamily: "var(--font-serif)", color: "var(--maroon)", marginBottom: "8px" }}>{tr("14 माहेश्वर सूत्र (पाणिनीय वर्णमाला की कुंजी)")}</h3>
            <p lang="sa" dir="ltr" style={{ fontFamily: "var(--font-serif)", fontSize: "1.12rem", color: "var(--text)", fontWeight: 600 }}>
                १. अइउण् । २. ऋऌक् । ३. एओङ् । ४. ऐऔच् । ५. हयवरट् । ६. लण् । ७. ञमङणनम् । ८. झभञ् । ९. घढधष् । १०. जबगडदश् । ११. खफछठथचटतव् । १२. कपय् । १३. शषसर् । १४. हल् ॥
            </p>
            <p style={{ marginTop: "10px", color: "var(--text-secondary)", fontSize: "0.95rem" }}>
                <strong style={{ color: "var(--text)" }}>{tr("कक्षा में कैसे सीखते हैं:")}</strong>{" "}
                {rich(tr("इन्हीं 14 सूत्रों से 42 प्रत्याहार (जैसे {ac} = सभी स्वर, {hal} = सभी व्यंजन, {yan} = य् व् र् ल्) बनते हैं, जिससे हज़ारों शब्दों की संधि कुछ ही नियमों में समझ आ जाती है।"), {
                    ac: <em>अच्</em>,
                    hal: <em>हल्</em>,
                    yan: <em>यण्</em>
                })}
            </p>
        </>
    );
}

function PaniniSample() {
    const { tr } = useLang();
    return (
        <>
            <h3 style={{ fontFamily: "var(--font-serif)", color: "var(--maroon)", marginBottom: "8px" }}>{tr("सूत्र-व्याख्या उदाहरण: “इको यणचि” (अष्टाध्यायी ६.१.७७)")}</h3>
            <p style={{ color: "var(--text)" }}>
                <strong>{tr("पदच्छेद:")}</strong> इकः ({tr("षष्ठी")}) + यण् ({tr("प्रथमा")}) + अचि ({tr("सप्तमी")})
            </p>
            <p style={{ marginTop: "8px", color: "var(--text-secondary)", fontSize: "0.95rem" }}>
                <strong style={{ color: "var(--text)" }}>{tr("सरल अर्थ:")}</strong>{" "}
                {rich(tr("यदि {ik} (इ, उ, ऋ, ऌ) के बाद कोई असवर्ण स्वर ({ac}) आए, तो {ik} के स्थान पर क्रमशः {yan} (य्, व्, र्, ल्) हो जाता है।"), {
                    ik: <em>इक्</em>,
                    ac: <em>अच्</em>,
                    yan: <em>यण्</em>
                })}
                <br />
                <strong style={{ color: "var(--text)" }}>{tr("उदाहरण:")}</strong> प्रति + एकम् = प्रत्येकम् | सु + आगतम् = स्वागतम्।
            </p>
        </>
    );
}

function MantraSample() {
    const { tr } = useLang();
    return (
        <>
            <h3 style={{ fontFamily: "var(--font-serif)", color: "var(--maroon)", marginBottom: "8px" }}>{tr("वैदिक उच्चारण नियम (स्वर एवं स्पष्टता)")}</h3>
            <p lang="sa" dir="ltr" style={{ fontFamily: "var(--font-serif)", fontSize: "1.12rem", color: "var(--text)", fontWeight: 600 }}>
                ॐ भद्रं कर्णेभिः शृणुयाम देवा भद्रं पश्येमाक्षभिर्यजत्राः ।<br />
                स्थिरैरङ्गैस्तुष्टुवांसस्तनूभिर्व्यशेम देवहितं यदायुः ॥
            </p>
            <p style={{ marginTop: "10px", color: "var(--text-secondary)", fontSize: "0.95rem" }}>
                <strong style={{ color: "var(--text)" }}>{tr("प्रशिक्षण विधि:")}</strong> {tr("ह्रस्व-दीर्घ-प्लुत मात्रा, अनुस्वार-विसर्ग के सही उच्चारण-स्थान और सस्वर पाठ का व्यक्तिगत अभ्यास कराया जाता है।")}
            </p>
        </>
    );
}

export const SUTRA_SAMPLES: Record<SutraKey, ReactNode> = {
    maheshwara: <MaheshwaraSample />,
    panini: <PaniniSample />,
    mantra: <MantraSample />
};
