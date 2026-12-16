import type { Metadata } from "next";
import { pageMetadata } from "@/lib/i18n/metadata";
import "./yoga.css";
import YogaPage from "@/components/yoga/YogaPage";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata((await params).lang, "/yoga", "पर्सनल योग एवं ध्यान केंद्र | Panditji Seva");
}

export default function Page() {
    return <YogaPage />;
}
