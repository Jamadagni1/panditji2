import type { Metadata } from "next";
import "./naamin.css";
import SubNavbar from "@/components/SubNavbar";
import Reveal from "@/components/Reveal";
import NaaminLinkPicker from "@/components/naamin/NaaminLinkPicker";

export const metadata: Metadata = {
    title: "नामिन् (Naamin) | Panditji Seva"
};

export default function NaaminPage() {
    return (
        <div className="naamin-page">
            <SubNavbar />

            <section className="hero section" style={{ minHeight: "62vh", paddingTop: "145px" }}>
                <div className="container text-center">
                    <div className="section-header" style={{ marginBottom: "2rem" }}>
                        <h1 className="section-title naamin-title">
                            नामिन् <span style={{ color: "var(--accent)" }}>(Naamin)</span> सेवा
                        </h1>
                        <p className="section-subtitle">
                            वैदिक ज्योतिष, संस्कृत अर्थ और आधुनिक सौंदर्य के साथ शिशु व ब्रांड नामकरण का संपूर्ण प्लेटफ़ॉर्म।
                        </p>
                    </div>

                    <div className="naamin-cta-card">
                        <div className="naamin-badge">
                            <i className="fas fa-wand-sparkles"></i> आधिकारिक नामकरण प्लेटफ़ॉर्म
                        </div>

                        <h2 style={{ fontSize: "1.8rem", marginBottom: "0.4rem" }}>सीधे Naamin वेबसाइट पर जाएं</h2>
                        <p style={{ opacity: 0.88, fontSize: "1rem" }}>
                            1 लाख+ अर्थपूर्ण नाम, नक्षत्र-राशि चयन और विशेष नामकरण अनुभव के लिए नीचे लिंक पर क्लिक करें।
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
                            <h3>वैदिक अर्थ</h3>
                            <p>हर नाम का गहरा संस्कृत और वेदों से जुड़ा अर्थ।</p>
                        </div>
                        <div className="service-card">
                            <div className="service-icon"><i className="fas fa-star"></i></div>
                            <h3>नक्षत्र आधारित</h3>
                            <p>पूर्णतः जन्मपत्री और ग्रह-नक्षत्रों के अनुकूल नाम।</p>
                        </div>
                        <div className="service-card">
                            <div className="service-icon"><i className="fas fa-microphone"></i></div>
                            <h3>आधुनिक उच्चारण</h3>
                            <p>ऐसे नाम जो बोलने में आसान और आधुनिक लगें।</p>
                        </div>
                    </div>
                </div>
            </section>

            <Reveal />
        </div>
    );
}
