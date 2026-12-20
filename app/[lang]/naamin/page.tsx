import type { Metadata } from "next";
import { pageMetadata } from "@/lib/i18n/metadata";
import T from "@/components/T";
import "./naamin.css";
import SubNavbar from "@/components/SubNavbar";
import Reveal from "@/components/Reveal";
import NaaminLinkPicker from "@/components/naamin/NaaminLinkPicker";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata((await params).lang, "/naamin", "नामिन् (Naamin) | Panditji Seva");
}

export default function NaaminPage() {
    return (
        <div className="naamin-page">
            <SubNavbar />

            <section className="hero section" style={{ minHeight: "62vh", paddingTop: "145px" }}>
                <div className="container text-center">
                    <div className="section-header" style={{ marginBottom: "2rem" }}>
                        <h1 className="section-title naamin-title">
                            <T>नामिन्</T> <span style={{ color: "var(--primary)" }}>(Naamin)</span> <T>सेवा</T>
                        </h1>
                        <p className="section-subtitle">
                            <T>वैदिक ज्योतिष, संस्कृत अर्थ और आधुनिक सौंदर्य के साथ शिशु व ब्रांड नामकरण का संपूर्ण प्लेटफ़ॉर्म।</T>
                        </p>
                    </div>

                    <div className="naamin-cta-card">
                        <div className="naamin-badge">
                            <i className="fas fa-wand-sparkles"></i> <T>आधिकारिक नामकरण प्लेटफ़ॉर्म</T>
                        </div>

                        <h2 style={{ fontSize: "1.8rem", marginBottom: "0.4rem" }}><T>सीधे Naamin वेबसाइट पर जाएं</T></h2>
                        <p style={{ opacity: 0.88, fontSize: "1rem" }}>
                            <T>1 लाख+ अर्थपूर्ण नाम, नक्षत्र-राशि चयन और विशेष नामकरण अनुभव के लिए नीचे लिंक पर क्लिक करें।</T>
                        </p>

                        <NaaminLinkPicker />
                    </div>
                </div>
            </section>

            <section className="section">
                <div className="container">
                    <div className="services-grid">
                        <div className="service-card">
                            <div className="service-icon"><i className="fas fa-book"></i></div>
                            <h3><T>वैदिक अर्थ</T></h3>
                            <p><T>हर नाम का गहरा संस्कृत और वेदों से जुड़ा अर्थ।</T></p>
                        </div>
                        <div className="service-card">
                            <div className="service-icon"><i className="fas fa-star"></i></div>
                            <h3><T>नक्षत्र आधारित</T></h3>
                            <p><T>पूर्णतः जन्मपत्री और ग्रह-नक्षत्रों के अनुकूल नाम।</T></p>
                        </div>
                        <div className="service-card">
                            <div className="service-icon"><i className="fas fa-microphone"></i></div>
                            <h3><T>आधुनिक उच्चारण</T></h3>
                            <p><T>ऐसे नाम जो बोलने में आसान और आधुनिक लगें।</T></p>
                        </div>
                    </div>
                </div>
            </section>

            <Reveal />
        </div>
    );
}
