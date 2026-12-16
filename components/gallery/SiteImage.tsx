"use client";
import { useEffect, useState } from "react";
import { useLang } from "@/lib/lang";
import { IMAGE_PLACEHOLDER, siteImage } from "@/lib/gallery-data";

type Props = {
    imgKey: string;
    alt: string;
    className?: string;
    /** Remote URL tried once if the local image fails to load. */
    fallback?: string;
    /** Makes the image a keyboard-reachable button that reports the resolved src. */
    onImageClick?: (src: string) => void;
};

/** <img> whose source comes from the site image bank (siteImage) with error fallbacks. */
export default function SiteImage({ imgKey, alt, className, fallback, onImageClick }: Props) {
    const { tr } = useLang();
    const [src, setSrc] = useState<string>(IMAGE_PLACEHOLDER);

    useEffect(() => {
        setSrc(siteImage(imgKey));
    }, [imgKey]);

    const handleError = () => {
        if (src === IMAGE_PLACEHOLDER) return;
        setSrc(fallback && src !== fallback ? fallback : IMAGE_PLACEHOLDER);
    };

    const img = <img src={src} alt={alt} className={className} loading="lazy" decoding="async" onError={handleError} />;

    if (!onImageClick) return img;

    return (
        <button type="button" className="site-image-button" aria-label={tr("{alt} (बड़ा देखें)", { alt })} onClick={() => onImageClick(src)}>
            {img}
        </button>
    );
}
