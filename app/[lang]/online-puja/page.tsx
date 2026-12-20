import type { Metadata } from "next";
import { pageMetadata } from "@/lib/i18n/metadata";
import "./online-puja.css";
import OnlinePujaPage from "@/components/online-puja/OnlinePujaPage";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata(
        (await params).lang,
        "/online-puja",
        "ऑनलाइन पूजा व मंदिर पूजा | Panditji Seva",
        "Book authentic online temple pujas and sankalp sevas at sacred temples across India with optional prasad delivery."
    );
}

export default function Page() {
    return <OnlinePujaPage />;
}
