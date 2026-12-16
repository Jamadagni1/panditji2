import type { Metadata } from "next";
import { pageMetadata } from "@/lib/i18n/metadata";
import T from "@/components/T";
import Link from "@/components/LocalLink";
import SubNavbar from "@/components/SubNavbar";
import Reveal from "@/components/Reveal";
import HoroscopeView from "@/components/horoscope/HoroscopeView";
import "./horoscope.css";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata((await params).lang, "/horoscope", "आज का राशिफल एवं 2027 वार्षिक राशिफल | Panditji Seva");
}

export default function HoroscopePage() {
    return (
        <>
            <SubNavbar>
                <li><Link className="nav-link" href="/panchang"><i className="fas fa-calendar-alt"></i> <T>पंचांग</T></Link></li>
                <li><Link className="nav-link" href="/tools"><i className="fas fa-tools"></i> <T>पूजा टूल्स</T></Link></li>
                <li><Link className="nav-link" href="/"><i className="fas fa-arrow-left"></i> <T>होम वापस जाएं</T></Link></li>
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
