import type { Metadata } from "next";
import { pageMetadata } from "@/lib/i18n/metadata";
import "../marketplace.css";
import "./kundli-matching.css";
import KundliMatchingPage from "@/components/kundli/KundliMatchingPage";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata(
        (await params).lang,
        "/kundli-matching",
        "कुंडली एवं विवाह मिलान | Panditji Seva",
        "व्यक्तिगत जन्म कुंडली (Janam Patri) विश्लेषण और अष्टकूट गुण मिलान (Marriage Matching) ऑनलाइन व कॉल परामर्श बुक करें।"
    );
}

export default function Page() {
    return <KundliMatchingPage />;
}
