import type { ReactNode } from "react";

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