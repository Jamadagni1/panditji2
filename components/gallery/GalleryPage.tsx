"use client";
import { TouchEvent, useEffect, useRef, useState } from "react";
import Link from "@/components/LocalLink";
import Reveal from "@/components/Reveal";
import SubNavbar from "@/components/SubNavbar";
import { useLang } from "@/lib/lang";
import { siteImage } from "@/lib/gallery-data";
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

/** A published photo from the gallery_items table (only published, permission-confirmed rows reach the page). */
export type GalleryDbItem = { id: string; title: string; imageUrl: string; eventName: string; eventDate: string };

type Slide = { key: string; src: string; title: string; caption: string };

const SWIPE_MIN_PX = 50;

export default function GalleryPage({ items = [] }: { items?: GalleryDbItem[] }) {
    const { tr } = useLang();
    const [current, setCurrent] = useState<number | null>(null);
    const lightboxRef = useRef<HTMLDivElement>(null);
    const touchStartX = useRef<number | null>(null);

    const slides: Slide[] = [
        ...GALLERY_ITEMS.map((item) => ({ key: item.key, src: siteImage(item.key), title: item.title, caption: item.title })),
        ...items.map((item) => ({
            key: `db-${item.id}`,
            src: item.imageUrl,
            title: item.title,
            caption: [item.title, item.eventName, item.eventDate].filter(Boolean).join(" · ")
        }))
    ].filter((slide) => !slide.src.startsWith("data:image/svg+xml"));

    const count = slides.length;
    const isOpen = current !== null;
    const slide = current !== null ? slides[current] : undefined;

    const closeLightbox = () => setCurrent(null);
    useDialog(isOpen, lightboxRef, closeLightbox);

    const step = (delta: number) => setCurrent((c) => (c === null || count === 0 ? c : (c + delta + count) % count));

    const openSlide = (key: string) => {
        const index = slides.findIndex((s) => s.key === key);
        if (index >= 0) setCurrent(index);
    };

    // Arrow keys move between photos while the lightbox is open.
    useEffect(() => {
        if (!isOpen) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "ArrowRight") setCurrent((c) => (c === null ? c : (c + 1) % count));
            if (e.key === "ArrowLeft") setCurrent((c) => (c === null ? c : (c - 1 + count) % count));
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [isOpen, count]);

    const onTouchStart = (e: TouchEvent<HTMLDivElement>) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
    };

    const onTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
        const start = touchStartX.current;
        touchStartX.current = null;
        const end = e.changedTouches[0]?.clientX;
        if (start === null || end === undefined) return;
        const dx = end - start;
        if (Math.abs(dx) >= SWIPE_MIN_PX) step(dx < 0 ? 1 : -1);
    };

    return (
        <div className="gallery-page">
            <Reveal />
            <SubNavbar>
                <li><Link className="nav-link" href="/samagri"><i className="fas fa-shopping-basket"></i> {tr("पूजा सामग्री")}</Link></li>
                <li><Link className="nav-link" href="/"><i className="fas fa-arrow-left"></i> {tr("होम वापस जाएं")}</Link></li>
            </SubNavbar>

            <section className="section gallery-section">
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
                                    onImageClick={() => openSlide(item.key)}
                                />
                                <div className="gallery-card-caption">{tr(item.title)}</div>
                            </div>
                        ))}
                        {items.map((item) => (
                            <div key={item.id} className="gallery-card">
                                <button
                                    type="button"
                                    className="site-image-button"
                                    aria-label={`${item.title} (${tr("बड़ा देखें")})`}
                                    onClick={() => openSlide(`db-${item.id}`)}
                                >
                                    <img src={item.imageUrl} alt={item.title} className="gallery-zoom-img" loading="lazy" decoding="async" />
                                </button>
                                <div className="gallery-card-caption">
                                    {item.title}
                                    {item.eventName && <small className="gallery-card-meta"> · {item.eventName}</small>}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Image Zoom Lightbox Modal with previous/next, arrow keys and swipe */}
            <div
                id="galleryLightbox"
                ref={lightboxRef}
                className={`lightbox-modal${isOpen ? " open" : ""}`}
                role="dialog"
                aria-modal="true"
                aria-label={tr("छवि दृश्य")}
                onClick={closeLightbox}
                onTouchStart={onTouchStart}
                onTouchEnd={onTouchEnd}
            >
                <button type="button" className="lightbox-close" aria-label={tr("बंद करें")} onClick={closeLightbox}>
                    &times;
                </button>
                {count > 1 && (
                    <button
                        type="button"
                        className="gallery-lightbox-nav gallery-lightbox-prev"
                        aria-label={tr("पिछली छवि")}
                        onClick={(e) => {
                            e.stopPropagation();
                            step(-1);
                        }}
                    >
                        &#8249;
                    </button>
                )}
                <img
                    id="lightboxImg"
                    src={slide?.src || undefined}
                    alt={slide?.title ? tr(slide.title) : ""}
                    onClick={(e) => e.stopPropagation()}
                />
                {count > 1 && (
                    <button
                        type="button"
                        className="gallery-lightbox-nav gallery-lightbox-next"
                        aria-label={tr("अगली छवि")}
                        onClick={(e) => {
                            e.stopPropagation();
                            step(1);
                        }}
                    >
                        &#8250;
                    </button>
                )}
                <p id="lightboxCaption" onClick={(e) => e.stopPropagation()}>
                    {slide?.caption ? tr(slide.caption) : ""}
                    {count > 1 && current !== null && <small className="gallery-lightbox-count"> {current + 1} / {count}</small>}
                </p>
            </div>
        </div>
    );
}
