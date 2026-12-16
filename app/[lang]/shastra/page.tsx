import type { Metadata } from "next";
import { pageMetadata } from "@/lib/i18n/metadata";
import T from "@/components/T";
import Link from "@/components/LocalLink";
import "./shastra.css";
import SubNavbar from "@/components/SubNavbar";
import ShastraPage from "@/components/shastra/ShastraPage";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata((await params).lang, "/shastra", "संस्कृत एवं शास्त्र प्रशिक्षण | Panditji Seva");
}

export default function Shastra() {
    return (
        <>
            <SubNavbar>
                <li>
                    <Link className="nav-link" href="/books"><i className="fas fa-book-open"></i> <T>धर्म ग्रंथ</T></Link>
                </li>
                <li>
                    <Link className="nav-link" href="/tools"><i className="fas fa-tools"></i> <T>पूजा टूल्स</T></Link>
                </li>
                <li>
                    <Link className="nav-link" href="/"><i className="fas fa-arrow-left"></i> <T>होम वापस जाएं</T></Link>
                </li>
            </SubNavbar>
            <ShastraPage />
        </>
    );
}
