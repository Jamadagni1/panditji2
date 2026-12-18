"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "@/components/LocalLink";
import { useLang } from "@/lib/lang";
import SubNavbar from "@/components/SubNavbar";
import Reveal from "@/components/Reveal";
import { SHASTRA_FILTERS, ShastraBook, ShastraFilter, filterShastraBooks } from "@/lib/books-data";
import { localeOf } from "@/lib/i18n/config";

export default function BooksPage({ items }: { items: ShastraBook[] }) {
    const { lang, tr } = useLang();
    const [cat, setCat] = useState<ShastraFilter>("all");
    const [query, setQuery] = useState("");
    const [openId, setOpenId] = useState<string | null>(null);
    const closeRef = useRef<HTMLButtonElement>(null);

    const filtered = useMemo(() => filterShastraBooks(items, query, cat, tr), [items, query, cat, tr]);
    const openBook = items.find((b) => b.id === openId) ?? null;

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
                <li><Link className="nav-link" href="/tools"><i className="fas fa-tools"></i>{" "}{tr("पूजा टूल्स")}</Link></li>
                <li><Link className="nav-link" href="/"><i className="fas fa-arrow-left"></i>{" "}{tr("होम वापस जाएं")}</Link></li>
            </SubNavbar>

            <Reveal />

            <section className="section" style={{ paddingTop: "145px", minHeight: "100vh" }}>
                <div className="container">
                    <div className="section-header">
                        <h1 className="section-title">
                            {tr("पवित्र")}{" "}<span style={{ color: "var(--accent, #ff6b35)" }}>{tr("धर्म ग्रंथ एवं शास्त्र")}</span>
                        </h1>
                        <p className="section-subtitle">
                            {tr("वेद, वेदांग, उपनिषद, रामायण, महाभारत, गीता, पुराण, दर्शन और संस्कृत साहित्य का सुव्यवस्थित संग्रह।")}
                        </p>
                    </div>

                    {/* Filter & Search */}
                    <div className="shastra-toolbar">
                        <input
                            type="text"
                            className="shastra-search-input"
                            placeholder={tr("ग्रंथ, ऋषि, विषय या दर्शन खोजें (जैसे: उपनिषद, न्याय, पंचतंत्र, शिव पुराण)...")}
                            value={query}
                            aria-label={tr("ग्रंथ खोजें")}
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
                                    {tr(f.label)}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="shastra-count-info" aria-live="polite">{tr("कुल प्रदर्शित ग्रंथ/संग्रह: {n}", { n: new Intl.NumberFormat(localeOf(lang)).format(filtered.length) })}</div>

                    <div className="pandits-grid">
                        {filtered.length === 0 ? (
                            <p style={{ opacity: 0.8, gridColumn: "1 / -1", textAlign: "center" }}>
                                {tr("कोई ग्रंथ नहीं मिला। कृपया खोज शब्द या श्रेणी बदलकर देखें।")}
                            </p>
                        ) : (
                            filtered.map((book) => (
                                <div
                                    key={book.id}
                                    className="pandit-card"
                                    style={{ padding: "1.8rem", display: "flex", flexDirection: "column", justifyContent: "space-between" }}
                                >
                                    <div>
                                        <span className="shastra-cat-badge">{tr(book.catLabel)}</span>
                                        <div className="service-icon" style={{ marginBottom: "0.9rem" }}>
                                            <i className={`fas ${book.icon}`}></i>
                                        </div>
                                        <h3 style={{ fontSize: "1.3rem", marginBottom: "10px", lineHeight: 1.4 }}>{tr(book.title)}</h3>
                                        <p style={{ color: "#cbd5e1", marginBottom: "18px", lineHeight: 1.65 }}>{tr(book.desc)}</p>
                                    </div>
                                    <button
                                        type="button"
                                        className="book-btn"
                                        style={{ padding: "0.9rem", width: "100%" }}
                                        onClick={() => setOpenId(book.id)}
                                    >
                                        <i className="fas fa-book-open"></i>{" "}{tr("अभी पढ़ें")}
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </section>

            {/* Reader Modal */}
            {openBook && (
                <div className="shastra-modal open" onClick={() => setOpenId(null)}>
                    <div
                        className="shastra-modal-box"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="book-modal-title"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            ref={closeRef}
                            type="button"
                            className="shastra-modal-close"
                            onClick={() => setOpenId(null)}
                            aria-label={tr("बंद करें")}
                        >
                            &times;
                        </button>
                        <div>
                            <span className="shastra-cat-badge">{tr(openBook.catLabel)}</span>
                            <h2 id="book-modal-title" style={{ color: "var(--gold, #FDCB6E)", fontSize: "1.65rem", marginBottom: "10px" }}>{tr(openBook.title)}</h2>
                            <p style={{ lineHeight: 1.75, color: "#e2e8f0", marginBottom: "1rem" }}>{tr(openBook.desc)}</p>
                            <h4 style={{ color: "#FDCB6E", marginBottom: "6px" }}>
                                <i className="fas fa-list-ul"></i>{" "}{tr("प्रमुख विभाजन व विषय-क्रम")}
                            </h4>
                            <p style={{ lineHeight: 1.8, color: "#cbd5e1" }}>{tr(openBook.structure)}</p>
                            <div className="shastra-quote-box">
                                <strong style={{ color: "var(--gold, #FDCB6E)", display: "block", marginBottom: "4px" }}>
                                    {tr("प्रसिद्ध वचन / सूत्र / श्लोक:")}
                                </strong>
                                {/* Verses stay in the original; the Mahapurana entry is prose, so it is translated. */}
                                <span>{openBook.id === "mahapuranas_18" ? tr(openBook.sample) : openBook.sample}</span>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
