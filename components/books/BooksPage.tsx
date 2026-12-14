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