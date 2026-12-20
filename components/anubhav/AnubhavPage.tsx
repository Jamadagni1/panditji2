"use client";
import { useState } from "react";
import Link from "@/components/LocalLink";
import { useLang } from "@/lib/lang";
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
    const { tr } = useLang();
    const [tab, setTab] = useState<ExpTab>("timeline");

    return (
        <div className="anubhav-page">
            <SubNavbar>
                <li><Link className="nav-link" href="/tools"><i className="fas fa-tools"></i>{" "}{tr("पूजा टूल्स")}</Link></li>
                <li><Link className="nav-link" href="/yoga"><i className="fas fa-spa"></i>{" "}{tr("योग")}</Link></li>
                <li><Link className="nav-link" href="/"><i className="fas fa-arrow-left"></i>{" "}{tr("होम वापस जाएं")}</Link></li>
            </SubNavbar>

            <Reveal />

            <section className="section">
                <div className="container">
                    <div className="section-header">
                        <h1 className="section-title">
                            {tr("वैदिक")}{" "}<span style={{ color: "var(--primary)" }}>{tr("अनुभव एवं शास्त्र स्पष्टता")}</span>
                        </h1>
                        <p className="section-subtitle">
                            {tr("केवल बुकिंग नहीं—अनुष्ठान का वास्तविक भाव, भय-मुक्त शास्त्र ज्ञान, संस्कृत शब्द-मूल, परिवार के लिए संस्कार संवाद और पूजा के बाद की सात्विक दिनचर्या।")}
                        </p>

                        <div className="exp-nav-pills" role="tablist">
                            {EXP_PILLS.map((p) => (
                                <button
                                    key={p.key}
                                    id={`anubhav-tab-${p.key}`}
                                    type="button"
                                    role="tab"
                                    className={`exp-pill-btn${tab === p.key ? " active" : ""}`}
                                    aria-selected={tab === p.key}
                                    aria-controls={`anubhav-panel-${p.key}`}
                                    onClick={() => setTab(p.key)}
                                >
                                    <i className={`fas ${p.icon}`}></i> {tr(p.label)}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div
                        role="tabpanel"
                        id={`anubhav-panel-${tab}`}
                        aria-labelledby={`anubhav-tab-${tab}`}
                    >
                        <TimelinePanel active={tab === "timeline"} />
                        <MythPanel active={tab === "myth"} />
                        <SanskritPanel active={tab === "sanskrit"} />
                        <FamilyPanel active={tab === "family"} />
                        <PostPujaPanel active={tab === "postpuja"} />
                    </div>
                </div>
            </section>
        </div>
    );
}
