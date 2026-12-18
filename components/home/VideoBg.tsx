"use client";
import { useEffect, useRef, useState } from "react";
import { useLang } from "@/lib/lang";
import { useSiteConfig } from "@/lib/site-config";

export default function VideoBg() {
    const { tr } = useLang();
    const { video_url } = useSiteConfig();
    const videoRef = useRef<HTMLVideoElement>(null);
    const [muted, setMuted] = useState(true);

    // React's `muted` prop does not reliably set the DOM property; autoplay needs it muted first.
    // Reduced-motion users keep the still dark backdrop instead of a moving video.
    useEffect(() => {
        const v = videoRef.current;
        if (!v) return;
        v.muted = true;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        v.play().catch(() => {});
    }, []);

    const toggle = () => {
        const v = videoRef.current;
        if (!v) return;
        const next = !v.muted;
        v.muted = next;
        if (!next) {
            v.volume = 1;
            v.play().catch(() => {});
        }
        setMuted(next);
    };

    return (
        <div className="video-bg-container">
            <video ref={videoRef} id="bgVideoPlayer" loop playsInline preload="metadata" className="bg-video">
                <source key={video_url} src={video_url} type="video/mp4" />
            </video>
            <div className="video-overlay"></div>

            <button
                id="muteBtn"
                type="button"
                className="mute-btn"
                onClick={toggle}
                title={tr("आवाज़ चालू/बंद करें")}
                aria-label={tr(muted ? "आवाज़ चालू करें" : "आवाज़ बंद करें")}
            >
                <i className={muted ? "fas fa-volume-mute" : "fas fa-volume-up"}></i>
            </button>
        </div>
    );
}
