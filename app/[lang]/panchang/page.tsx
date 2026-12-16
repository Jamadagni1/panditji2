import type { Metadata } from "next";
import { pageMetadata } from "@/lib/i18n/metadata";
import T from "@/components/T";
import Link from "@/components/LocalLink";
import SubNavbar from "@/components/SubNavbar";
import Reveal from "@/components/Reveal";
import PanchangView from "@/components/panchang/PanchangView";
import "./panchang.css";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata((await params).lang, "/panchang", "विस्तृत पंचांग एवं मुहूर्त | Panditji Seva");
}

export default function PanchangPage() {
    return (
        <>
            <SubNavbar>
                <li><Link className="nav-link" href="/tools"><i className="fas fa-tools"></i> <T>पूजा टूल्स</T></Link></li>
                <li><Link className="nav-link" href="/samagri"><i className="fas fa-shopping-basket"></i> <T>पूजा सामग्री</T></Link></li>
                <li><Link className="nav-link" href="/"><i className="fas fa-arrow-left"></i> <T>होम वापस जाएं</T></Link></li>
            </SubNavbar>
            <Reveal />
            <section className="section panchang-section" style={{ paddingTop: 140, minHeight: "85vh" }}>
                <div className="container">
                    <PanchangView />
                </div>
            </section>
        </>
    );
}
