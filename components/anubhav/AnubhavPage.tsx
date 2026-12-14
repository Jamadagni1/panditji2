"use client";
import { useState } from "react";
import Link from "next/link";
import SubNavbar from "@/components/SubNavbar";
import Reveal from "@/components/Reveal";
import TimelinePanel from "@/components/anubhav/TimelinePanel";
import MythPanel from "@/components/anubhav/MythPanel";
import SanskritPanel from "@/components/anubhav/SanskritPanel";
import FamilyPanel from "@/components/anubhav/FamilyPanel";
import PostPujaPanel from "@/components/anubhav/PostPujaPanel";

type ExpTab = "timeline" | "myth" | "sanskrit" | "family" | "postpuja";

const EXP_PILLS: { key: ExpTab; icon: string; label: string }[] = [
    { key: "timeline", icon: "fa-route", label: "1. संकल्प से पूर्णाहुति तक" },
    { key: "myth", icon: "fa-shield-heart", label: "2. भ्रम बनाम शास्त्र" },
    { key: "sanskrit", icon: "fa-language", label: "3. संस्कृत शब्द-मूल खोज" },
    { key: "family", icon: "fa-children", label: "4. परिवार व बच्चों के संस्कार" },
    { key: "postpuja", icon: "fa-leaf", label: "5. अनुष्ठान के बाद की दिनचर्या" }
];

export default function AnubhavPage() {
    const [tab, setTab] = useState<ExpTab>("timeline");

    return (
        <div className="anubhav-page">
            <SubNavbar>
                <li><Link className="nav-link" href="/tools"><i className="fas fa-tools"></i> पूजा टूल्स</Link></li>
                <li><Link className="nav-link" href="/yoga"><i className="fas fa-spa"></i> योग</Link></li>
                <li><Link className="nav-link" href="/"><i className="fas fa-arrow-left"></i> होम वापस जाएं</Link></li>
            </SubNavbar>

            <Reveal />

            <section className="section" style={{ paddingTop: "145px", minHeight: "100vh" }}>