"use client";
import Link from "next/link";
import Reveal from "@/components/Reveal";
import SubNavbar from "@/components/SubNavbar";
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