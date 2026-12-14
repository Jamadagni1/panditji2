"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import SubNavbar from "@/components/SubNavbar";
import Reveal from "@/components/Reveal";
import { SHASTRA_BOOKS, SHASTRA_FILTERS, ShastraFilter, filterShastraBooks } from "@/lib/books-data";

export default function BooksPage() {
    const [cat, setCat] = useState<ShastraFilter>("all");
    const [query, setQuery] = useState("");
    const [openId, setOpenId] = useState<string | null>(null);
    const closeRef = useRef<HTMLButtonElement>(null);

    const filtered = useMemo(() => filterShastraBooks(query, cat), [query, cat]);
    const openBook = SHASTRA_BOOKS.find((b) => b.id === openId) ?? null;

    useEffect(() => {
        if (!openId) return;
        const trigger = document.activeElement as HTMLElement | null;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") setOpenId(null);
            // The reader has a single focusable control, so Tab must not escape behind the overlay.
            if (e.key === "Tab") {
                e.preventDefault();
                closeRef.current?.focus();
            }
        };
        document.addEventListener("keydown", onKey);
        closeRef.current?.focus();
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = prevOverflow;
            trigger?.focus();
        };
    }, [openId]);

    return (
        <div className="books-page">
            <SubNavbar>
                <li><Link className="nav-link" href="/tools"><i className="fas fa-tools"></i> पूजा टूल्स</Link></li>
                <li><Link className="nav-link" href="/"><i className="fas fa-arrow-left"></i> होम वापस जाएं</Link></li>
            </SubNavbar>

            <Reveal />

            <section className="section" style={{ paddingTop: "145px", minHeight: "100vh" }}>
                <div className="container">
                    <div className="section-header">
                        <h1 className="section-title">
                            पवित्र <span style={{ color: "var(--accent, #ff6b35)" }}>धर्म ग्रंथ एवं शास्त्र</span>
                        </h1>
                        <p className="section-subtitle">
                            वेद, वेदांग, उपनिषद, रामायण, महाभारत, गीता, पुराण, दर्शन और संस्कृत साहित्य का सुव्यवस्थित संग्रह।
                        </p>
                    </div>

                    {/* Filter & Search */}
                    <div className="shastra-toolbar">
                        <input
                            type="text"
                            className="shastra-search-input"
                            placeholder="ग्रंथ, ऋषि, विषय या दर्शन खोजें (जैसे: उपनिषद, न्याय, पंचतंत्र, शिव पुराण)..."
                            value={query}
                            aria-label="ग्रंथ खोजें"
                            onChange={(e) => setQuery(e.target.value)}
                        />
                        <div className="shastra-filters">
                            {SHASTRA_FILTERS.map((f) => (
                                <button
                                    key={f.key}
                                    type="button"
                                    className={`shastra-filter-btn${cat === f.key ? " active" : ""}`}
                                    aria-pressed={cat === f.key}
                                    onClick={() => setCat(f.key)}
                                >
                                    {f.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="shastra-count-info" aria-live="polite">कुल प्रदर्शित ग्रंथ/संग्रह: {filtered.length}</div>

                    <div className="pandits-grid">
                        {filtered.length === 0 ? (
                            <p style={{ opacity: 0.8, gridColumn: "1 / -1", textAlign: "center" }}>
                                कोई ग्रंथ नहीं मिला। कृपया खोज शब्द या श्रेणी बदलकर देखें।
                            </p>
                        ) : (
                            filtered.map((book) => (
                                <div
                                    key={book.id}
                                    className="pandit-card"
                                    style={{ padding: "1.8rem", display: "flex", flexDirection: "column", justifyContent: "space-between" }}
                                >
                                    <div>
                                        <span className="shastra-cat-badge">{book.catLabel}</span>
                                        <div className="service-icon" style={{ marginBottom: "0.9rem" }}>
                                            <i className={`fas ${book.icon}`}></i>
                                        </div>
                                        <h3 style={{ fontSize: "1.3rem", marginBottom: "10px", lineHeight: 1.4 }}>{book.title}</h3>
                                        <p style={{ color: "#cbd5e1", marginBottom: "18px", lineHeight: 1.65 }}>{book.desc}</p>
                                    </div>
                                    <button
                                        type="button"
                                        className="book-btn"