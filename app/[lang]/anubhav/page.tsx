import type { Metadata } from "next";
import { pageMetadata } from "@/lib/i18n/metadata";
import "./anubhav.css";
import AnubhavPage from "@/components/anubhav/AnubhavPage";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata((await params).lang, "/anubhav", "वैदिक अनुभव एवं शास्त्र स्पष्टता केंद्र | Panditji Seva");
}

export default function Page() {
    return <AnubhavPage tab="timeline" />;
}
