import type { Metadata } from "next";
import { pageMetadata } from "@/lib/i18n/metadata";
import "../marketplace.css";
import "../content-pages.css";
import EventsPage from "@/components/events/EventsPage";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata(
        (await params).lang,
        "/events",
        "धार्मिक कथा एवं आयोजन | Panditji Seva",
        "रामकथा, श्रीमद्भागवत कथा, सुंदरकांड पाठ, शिव पुराण, सत्संग और उत्सव महोत्सव के लिए अनुभवी कथावाचक व आयोजन टीम बुक करें।"
    );
}

export default function Page() {
    return <EventsPage />;
}
