import type { Metadata } from "next";
import { pageMetadata } from "@/lib/i18n/metadata";
import "./gallery.css";
import GalleryPage, { type GalleryDbItem } from "@/components/gallery/GalleryPage";
import { selectRows } from "@/lib/supabase";

type GalleryRow = {
    id: string;
    title: string;
    image_path: string;
    event_name: string | null;
    event_date: string | null;
};

// Only http(s) or site-relative image paths are rendered from the database.
const isSafeImageUrl = (url: string) => /^https?:\/\//.test(url) || url.startsWith("/");

async function loadGalleryItems(): Promise<GalleryDbItem[]> {
    try {
        const rows = await selectRows<GalleryRow>(
            "gallery_items",
            "select=id,title,image_path,event_name,event_date&published=eq.true&permission_confirmed=eq.true&order=created_at.desc&limit=200",
            60
        );
        return rows
            .filter((row) => isSafeImageUrl(row.image_path))
            .map((row) => ({
                id: row.id,
                title: row.title,
                imageUrl: row.image_path,
                eventName: row.event_name ?? "",
                eventDate: row.event_date ?? ""
            }));
    } catch (error) {
        // Table not created yet or database unreachable: the built-in photos still show.
        console.error("gallery items load failed", error);
        return [];
    }
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata((await params).lang, "/gallery", "गैलरी व दर्शन | Panditji Seva");
}

export default async function Page() {
    const items = await loadGalleryItems();
    return <GalleryPage items={items} />;
}
