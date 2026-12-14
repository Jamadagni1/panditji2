"use client";
import { FormEvent, useRef, useState } from "react";
import Link from "next/link";
import Reveal from "@/components/Reveal";
import SubNavbar from "@/components/SubNavbar";
import SiteImage from "@/components/gallery/SiteImage";
import { useDialog } from "@/components/gallery/useDialog";
import { WHATSAPP_NUMBER } from "@/lib/utils";

type Category = "fitness" | "traditional" | "healing";
type Filter = "all" | Category;

type YogaProgram = {
    id: string;
    cat: Category;
    imgKey: string;
    fallbackUrl: string;
    badge: string;
    isHot: boolean;
    title: string;
    desc: string;
    benefits: string[];
    asanas: string;
};

const HOT_YOGA: YogaProgram = {
    id: "hot_yoga",
    cat: "fitness",
    imgKey: "yoga_hot",
    fallbackUrl: "https://images.unsplash.com/photo-1518611012118-696072aa579a?w=800&q=80",
    badge: "हॉट योग (Hot Yoga)",
    isHot: true,
    title: "हॉट योग (Hot Yoga)",
    desc: "नियंत्रित गर्म वातावरण में गतिशील व स्थिर आसनों का क्रम, जिससे शरीर की जकड़न खुलती है, पसीने से डिटॉक्स होता है और सहनशक्ति बढ़ती है।",
    benefits: [
        "गहरा लचीलापन व मांसपेशियों की जकड़न में राहत",
        "तेज़ कैलोरी बर्न, डिटॉक्स और स्टैमिना वृद्धि",
        "श्वास नियंत्रण व मानसिक एकाग्रता"
    ],
    asanas: "ताड़ासन, उत्कटासन, गरुड़ासन, त्रिकोणासन, भुजंगासन, धनुरासन एवं शवासन"
};

const YOGA_PROGRAMS: YogaProgram[] = [
    HOT_YOGA,
    {
        id: "hatha_yoga",
        cat: "traditional",
        imgKey: "yoga_hatha",
        fallbackUrl: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800&q=80",
        badge: "पारंपरिक आधार",
        isHot: false,
        title: "पारंपरिक हठ योग",
        desc: "शरीर और मन के संतुलन के लिए शास्त्रीय आसन, षट्कर्म और बंध-मुद्राओं का क्रमबद्ध अभ्यास। शुरुआती साधकों के लिए सर्वोत्तम।",
        benefits: [
            "रीढ़ की हड्डी और जोड़ों की मजबूती",
            "पाचन तंत्र व रोग प्रतिरोधक क्षमता में सुधार",
            "सही बॉडी पोस्चर और ऊर्जा संतुलन"
        ],
        asanas: "वृक्षासन, पश्चिमोत्तानासन, अर्धमत्स्येन्द्रासन, सेतुबंधासन, सर्वांगासन"
    },
    {
        id: "meditation_pranayama",
        cat: "healing",