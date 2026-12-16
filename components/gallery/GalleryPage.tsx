"use client";
import { useRef, useState } from "react";
import Link from "@/components/LocalLink";
import Reveal from "@/components/Reveal";
import SubNavbar from "@/components/SubNavbar";
import { useLang } from "@/lib/lang";
import SiteImage from "@/components/gallery/SiteImage";
import { useDialog } from "@/components/gallery/useDialog";

const GALLERY_ITEMS = [
    { key: "gallery_1", title: "हवन एवं वैदिक यज्ञ" },
    { key: "gallery_2", title: "दीप एवं आरती दर्शन" },
    { key: "gallery_3", title: "संपूर्ण पूजा थाली" },
    { key: "gallery_4", title: "मंदिर एवं पवित्र स्थल" },
    { key: "gallery_5", title: "पुष्प एवं पूजन सामग्री" },
    { key: "gallery_6", title: "वैदिक अनुष्ठान" }
];

type Lightbox = { src: string; title: string; open: boolean };

export default function GalleryPage() {
    const { tr } = useLang();
    const [lightbox, setLightbox] = useState<Lightbox>({ src: "", title: "", open: false });
    const lightboxRef = useRef<HTMLDivElement>(null);

    const closeLightbox = () => setLightbox((l) => ({ ...l, open: false }));
    useDialog(lightbox.open, lightboxRef, closeLightbox);

    return (
        <div className="gallery-page">
            <Reveal />
            <SubNavbar>
                <li><Link className="nav-link" href="/samagri"><i className="fas fa-shopping-basket"></i> {tr("पूजा सामग्री")}</Link></li>
                <li><Link className="nav-link" href="/"><i className="fas fa-arrow-left"></i> {tr("होम वापस जाएं")}</Link></li>
            </SubNavbar>

            <section className="section" style={{ paddingTop: "150px", minHeight: "100vh" }}>
                <div className="container">
                    <div className="section-header">
                        <h1 className="section-title">{tr("गैलरी व दर्शन")}</h1>
                        <p className="section-subtitle">{tr("हमारे प्रमाणित पंडितों द्वारा संपन्न किए गए वैदिक अनुष्ठानों और पूजा-पाठ की कुछ झलकियां।")}</p>
                    </div>

                    <div className="gallery-grid" id="galleryGrid">
                        {GALLERY_ITEMS.map((item) => (
                            <div key={item.key} className="gallery-card">
                                <SiteImage
                                    imgKey={item.key}
                                    alt={tr(item.title)}
                                    className="gallery-zoom-img"
                                    onImageClick={(src) => {
                                        if (!src.startsWith("data:image/svg+xml")) setLightbox({ src, title: item.title, open: true });
                                    }}
                                />
                                <div className="gallery-card-caption">{tr(item.title)}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Image Zoom Lightbox Modal */}
            <div
                id="galleryLightbox"
                ref={lightboxRef}
                className={`lightbox-modal${lightbox.open ? " open" : ""}`}
                role="dialog"
                aria-modal="true"
                aria-label={tr("छवि दृश्य")}
                onClick={closeLightbox}
            >
                <button type="button" className="lightbox-close" aria-label={tr("बंद करें")} onClick={closeLightbox}>
                    &times;
                </button>
                <img
                    id="lightboxImg"
                    src={lightbox.src || undefined}
                    alt={lightbox.title && tr(lightbox.title)}
                    onClick={(e) => e.stopPropagation()}
                />
                <p id="lightboxCaption" onClick={(e) => e.stopPropagation()}>{lightbox.title && tr(lightbox.title)}</p>
            </div>
        </div>
    );
}
