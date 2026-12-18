import type { Metadata } from "next";
import { pageMetadata } from "@/lib/i18n/metadata";
import "./astrology.css";
import { getAstrologers } from "@/lib/content";
import AstrologyPage from "@/components/astrology/AstrologyPage";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata((await params).lang, "/astrology", "ज्योतिष परामर्श एवं कुंडली मार्गदर्शन | Panditji Seva");
}

export default async function Page() {
    return <AstrologyPage items={await getAstrologers()} />;
}
