import type { Metadata } from "next";
import Link from "next/link";
import SubNavbar from "@/components/SubNavbar";
import Reveal from "@/components/Reveal";
import HoroscopeView from "@/components/horoscope/HoroscopeView";
import "./horoscope.css";

export const metadata: Metadata = {
    title: "आज का राशिफल एवं 2027 वार्षिक राशिफल | Panditji Seva"
};

export default function HoroscopePage() {
    return (
        <>
            <SubNavbar>
                <li><Link className="nav-link" href="/panchang"><i className="fas fa-calendar-alt"></i> पंचांग</Link></li>
                <li><Link className="nav-link" href="/tools"><i className="fas fa-tools"></i> पूजा टूल्स</Link></li>
                <li><Link className="nav-link" href="/"><i className="fas fa-arrow-left"></i> होम वापस जाएं</Link></li>
            </SubNavbar>
            <Reveal />
            <section className="section horoscope-section" style={{ paddingTop: 145, minHeight: "100vh" }}>
                <div className="container">
                    <HoroscopeView />
                </div>
            </section>
        </>
    );
}
