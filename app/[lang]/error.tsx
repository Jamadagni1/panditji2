"use client";

import Link from "@/components/LocalLink";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
    return (
        <main className="section" style={{ minHeight: "100vh", display: "flex", alignItems: "center", background: "var(--bg)" }}>
            <div className="container" style={{ maxWidth: 580, textAlign: "center" }}>
                <span className="puja-tag" style={{ margin: "0 auto 16px" }}>Error</span>
                <h1 className="section-title" style={{ marginBottom: 14 }}>कुछ समस्या आ गई / Something went wrong</h1>
                <p className="section-subtitle" style={{ marginBottom: 28 }}>
                    इस पृष्ठ को लोड करने में अस्थायी समस्या आई। कृपया पुनः प्रयास करें।
                </p>
                <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
                    <button type="button" onClick={() => reset()} className="hero-cta cta-primary">
                        <i className="fas fa-rotate-right"></i> पुनः प्रयास करें
                    </button>
                    <Link href="/" className="hero-cta cta-secondary" style={{ color: "var(--text)", borderColor: "var(--border-strong)", background: "var(--surface)" }}>
                        <i className="fas fa-home"></i> होम
                    </Link>
                </div>
            </div>
        </main>
    );
}
