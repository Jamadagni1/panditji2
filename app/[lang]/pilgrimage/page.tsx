import type { Metadata } from "next";
import { pageMetadata } from "@/lib/i18n/metadata";
import "../marketplace.css";
import "../content-pages.css";
import PilgrimagePage from "@/components/pilgrimage/PilgrimagePage";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata(
        (await params).lang,
        "/pilgrimage",
        "तीर्थ यात्रा एवं मंदिर सेवाएं | Panditji Seva",
        "काशी, अयोध्या, उज्जैन, सोमनाथ, चार धाम व तिरुपति सहित भारत के प्रमुख तीर्थ स्थलों के लिए विश्वसनीय यात्रा और दर्शन पैकेज।"
    );
}

export default function Page() {
    return <PilgrimagePage />;
}
