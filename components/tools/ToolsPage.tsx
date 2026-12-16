"use client";
import { useState } from "react";
import SubNavbar from "@/components/SubNavbar";
import Reveal from "@/components/Reveal";
import { useLang } from "@/lib/lang";
import Link from "@/components/LocalLink";
import ChecklistPanel from "@/components/tools/ChecklistPanel";
import BudgetPanel from "@/components/tools/BudgetPanel";
import SankalpPanel from "@/components/tools/SankalpPanel";
import CompanionPanel from "@/components/tools/CompanionPanel";
import AudioPanel from "@/components/tools/AudioPanel";
import QaPanel from "@/components/tools/QaPanel";

type ToolTab = "checklist" | "budget" | "sankalp" | "companion" | "audio" | "qa";

const TOOL_TABS: { key: ToolTab; icon: string; label: string }[] = [
    { key: "checklist", icon: "fa-tasks", label: "घर की तैयारी" },
    { key: "budget", icon: "fa-calculator", label: "बजट कैलकुलेटर" },
    { key: "sankalp", icon: "fa-scroll", label: "मेरा संकल्प" },
    { key: "companion", icon: "fa-book-open", label: "पूजा गाइड" },
    { key: "audio", icon: "fa-volume-up", label: "मंत्र उच्चारण" },
    { key: "qa", icon: "fa-question-circle", label: "शास्त्र Q&A" }
];

export default function ToolsPage() {
    const { tr } = useLang();
    const [tab, setTab] = useState<ToolTab>("checklist");

    return (
        <div className="tools-page">
            <SubNavbar>
                <li><Link className="nav-link" href="/samagri"><i className="fas fa-shopping-basket"></i> {tr("पूजा सामग्री")}</Link></li>
                <li><Link className="nav-link" href="/gallery"><i className="fas fa-images"></i> {tr("गैलरी")}</Link></li>
                <li><Link className="nav-link" href="/"><i className="fas fa-arrow-left"></i> {tr("होम वापस जाएं")}</Link></li>
            </SubNavbar>

            <Reveal />

            <section className="section" style={{ paddingTop: "140px", minHeight: "100vh" }}>
                <div className="container">
                    <div className="section-header">
                        <h1 className="section-title">
                            {tr("वैदिक")} <span style={{ color: "var(--accent, #ff6b35)" }}>{tr("पूजा टूल्स व गाइड")}</span>
                        </h1>
                        <p className="section-subtitle">{tr("पूजा की तैयारी, बजट, संकल्प और शास्त्र-सम्मत जानकारी — सब एक ही जगह।")}</p>
                    </div>

                    {/* Feature Navigation Tabs */}
                    <div className="tools-tabs">
                        {TOOL_TABS.map((t) => (
                            <button
                                key={t.key}
                                type="button"
                                className={`tool-tab${tab === t.key ? " active" : ""}`}
                                aria-pressed={tab === t.key}
                                onClick={() => setTab(t.key)}
                            >
                                <i className={`fas ${t.icon}`}></i> {tr(t.label)}
                            </button>
                        ))}
                    </div>

                    <ChecklistPanel active={tab === "checklist"} />
                    <BudgetPanel active={tab === "budget"} />
                    <SankalpPanel active={tab === "sankalp"} />
                    <CompanionPanel active={tab === "companion"} />
                    <AudioPanel active={tab === "audio"} />
                    <QaPanel active={tab === "qa"} />
                </div>
            </section>
        </div>
    );
}
