"use client";
import { useState } from "react";
import SubNavbar from "@/components/SubNavbar";
import Reveal from "@/components/Reveal";
import Link from "next/link";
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
    const [tab, setTab] = useState<ToolTab>("checklist");

    return (
        <div className="tools-page">
            <SubNavbar>
                <li><Link className="nav-link" href="/samagri"><i className="fas fa-shopping-basket"></i> पूजा सामग्री</Link></li>
                <li><Link className="nav-link" href="/gallery"><i className="fas fa-images"></i> गैलरी</Link></li>
                <li><Link className="nav-link" href="/"><i className="fas fa-arrow-left"></i> होम वापस जाएं</Link></li>
            </SubNavbar>

            <Reveal />
