import type { Metadata } from "next";
import Link from "next/link";
import "./shastra.css";
import SubNavbar from "@/components/SubNavbar";
import ShastraPage from "@/components/shastra/ShastraPage";

export const metadata: Metadata = {
    title: "संस्कृत एवं शास्त्र प्रशिक्षण | Panditji Seva"
};

export default function Shastra() {
    return (
        <>
            <SubNavbar>
                <li>
                    <Link className="nav-link" href="/books"><i className="fas fa-book-open"></i> धर्म ग्रंथ</Link>
                </li>
                <li>
                    <Link className="nav-link" href="/tools"><i className="fas fa-tools"></i> पूजा टूल्स</Link>
                </li>
                <li>
                    <Link className="nav-link" href="/"><i className="fas fa-arrow-left"></i> होम वापस जाएं</Link>
                </li>
            </SubNavbar>
            <ShastraPage />
        </>
    );
}
