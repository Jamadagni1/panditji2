import type { Metadata } from "next";
import Link from "next/link";
import SubNavbar from "@/components/SubNavbar";
import Reveal from "@/components/Reveal";
import PanchangView from "@/components/panchang/PanchangView";
import "./panchang.css";

export const metadata: Metadata = {
    title: "विस्तृत पंचांग एवं मुहूर्त | Panditji Seva"
};

export default function PanchangPage() {
    return (
        <>
            <SubNavbar>
                <li><Link className="nav-link" href="/tools"><i className="fas fa-tools"></i> पूजा टूल्स</Link></li>
                <li><Link className="nav-link" href="/samagri"><i className="fas fa-shopping-basket"></i> पूजा सामग्री</Link></li>
                <li><Link className="nav-link" href="/"><i className="fas fa-arrow-left"></i> होम वापस जाएं</Link></li>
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
