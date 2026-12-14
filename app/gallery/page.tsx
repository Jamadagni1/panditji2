import type { Metadata } from "next";
import "./gallery.css";
import GalleryPage from "@/components/gallery/GalleryPage";

export const metadata: Metadata = {
    title: "गैलरी व दर्शन | Panditji Seva"
};

export default function Page() {
    return <GalleryPage />;
}
