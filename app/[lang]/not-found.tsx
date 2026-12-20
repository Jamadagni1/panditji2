import Link from "@/components/LocalLink";
import Navbar from "@/components/Navbar";

export default function NotFound() {
    return (
        <>
            <Navbar />
            <main className="section" style={{ minHeight: "70vh", display: "flex", alignItems: "center", paddingTop: "calc(var(--nav-h) + 40px)" }}>
                <div className="container" style={{ maxWidth: 620, textAlign: "center" }}>
                    <span className="puja-tag" style={{ margin: "0 auto 16px" }}>404</span>
                    <h1 className="section-title" style={{ marginBottom: 14 }}>पृष्ठ नहीं मिला / Page not found</h1>
                    <p className="section-subtitle" style={{ marginBottom: 28 }}>
                        आप जिस पृष्ठ को खोज रहे हैं वह उपलब्ध नहीं है या स्थानांतरित कर दिया गया है।
                        कृपया मुख्य पृष्ठ पर वापस जाएं।
                    </p>
                    <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
                        <Link href="/" className="hero-cta cta-primary">
                            <i className="fas fa-home"></i> होम पर जाएं
                        </Link>
                        <Link href="/services" className="hero-cta cta-secondary" style={{ color: "var(--text)", borderColor: "var(--border-strong)", background: "var(--surface)" }}>
                            <i className="fas fa-om"></i> सभी सेवाएं
                        </Link>
                    </div>
                </div>
            </main>
        </>
    );
}
