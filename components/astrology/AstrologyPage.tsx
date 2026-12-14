"use client";
import { ChangeEvent, CSSProperties, useMemo, useState } from "react";
import Link from "next/link";
import SubNavbar from "@/components/SubNavbar";
import Reveal from "@/components/Reveal";
import {
    ASTROLOGERS,
    ASTROLOGER_FILTERS,
    ASTRO_MEDIUMS,
    ASTRO_TOPICS,
    AstrologerFilter,
    AstroQueryForm,
    EMPTY_ASTRO_FORM,
    buildAstrologerBookingMessage,
    buildAstroQueryMessage,
    whatsappLink
} from "@/lib/astrology-data";

const sectionTitleStyle: CSSProperties = {
    color: "white",
    marginBottom: "1.2rem",
    fontSize: "1.9rem",
    borderLeft: "4px solid var(--gold)",
    paddingLeft: "15px"
};

const goldLabelStyle: CSSProperties = { color: "#FDCB6E", fontWeight: 600 };
const mutedStyle: CSSProperties = { color: "#cbd5e1" };

export default function AstrologyPage() {
    const [filter, setFilter] = useState<AstrologerFilter>("all");
    const [form, setForm] = useState<AstroQueryForm>(EMPTY_ASTRO_FORM);

    const astrologers = useMemo(
        () => ASTROLOGERS.filter((a) => filter === "all" || a.cat === filter),
        [filter]
    );

    const setField =
        (key: keyof AstroQueryForm) =>
        (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
            setForm((prev) => ({ ...prev, [key]: e.target.value }));

    return (
        <div className="astro-page">
            <SubNavbar>
                <li><Link className="nav-link" href="/horoscope"><i className="fas fa-star"></i> राशिफल व 2027</Link></li>
                <li><Link className="nav-link" href="/panchang"><i className="fas fa-calendar-alt"></i> पंचांग</Link></li>
                <li><Link className="nav-link" href="/"><i className="fas fa-arrow-left"></i> होम वापस जाएं</Link></li>
            </SubNavbar>

            <Reveal />

            {/* HERO & HIGHLIGHTS */}
            <section className="section" style={{ paddingTop: "145px", paddingBottom: "40px" }}>
                <div className="container">
                    <div className="section-header">
                        <h1 className="section-title">
                            वैदिक <span style={{ color: "var(--accent, #ff6b35)" }}>ज्योतिष परामर्श</span>
                        </h1>
                        <p className="section-subtitle">
                            जन्म कुंडली, विवाह व गुण मिलान, करियर दिशा, मुहूर्त और वास्तु — अनुभवी आचार्यों व ज्योतिषियों से स्पष्ट, व्यावहारिक और भय-मुक्त मार्गदर्शन।
                        </p>

                        <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", justifyContent: "center", marginTop: "1.5rem" }}>