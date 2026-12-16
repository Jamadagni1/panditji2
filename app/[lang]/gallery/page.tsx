import type { Metadata } from "next";
import { pageMetadata } from "@/lib/i18n/metadata";
import "./gallery.css";
import GalleryPage from "@/components/gallery/GalleryPage";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata((await params).lang, "/gallery", "गैलरी व दर्शन | Panditji Seva");
}

export default function Page() {
    return <GalleryPage />;
}
