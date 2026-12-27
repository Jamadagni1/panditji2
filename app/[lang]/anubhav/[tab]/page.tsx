import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageMetadata } from "@/lib/i18n/metadata";
import "../anubhav.css";
import AnubhavPage from "@/components/anubhav/AnubhavPage";
import { isExpTab } from "@/components/anubhav/tabs";

export async function generateMetadata({ params }: { params: Promise<{ lang: string; tab: string }> }): Promise<Metadata> {
    const { lang, tab } = await params;
    return pageMetadata(lang, `/anubhav/${tab}`, "वैदिक अनुभव एवं शास्त्र स्पष्टता केंद्र | Panditji Seva");
}

export default async function Page({ params }: { params: Promise<{ lang: string; tab: string }> }) {
    const { tab } = await params;
    if (!isExpTab(tab) || tab === "timeline") notFound();
    return <AnubhavPage tab={tab} />;
}
