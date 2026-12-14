"use client";
import { useEffect } from "react";

/**
 * Adds scroll-reveal to every `.section` on the page (port of script.js observer). Call `onHero` when #hero reveals.
 * Sections that mount later (async/conditional content) are picked up by the MutationObserver, so `.reveal-init`
 * content is never left permanently hidden.
 */
export default function Reveal({ onHero }: { onHero?: () => void }) {
    useEffect(() => {
        if (!("IntersectionObserver" in window)) {
            document.querySelectorAll(".section").forEach((el) => el.classList.add("revealed"));
            return;
        }
        const obs = new IntersectionObserver(
            (entries) => entries.forEach((e) => {
                if (e.isIntersecting) {
                    e.target.classList.add("revealed");
                    obs.unobserve(e.target);
                    if (e.target.id === "hero") onHero?.();
                }
            }),
            { threshold: 0 }
        );
        const observe = (el: Element) => {
            if (el.classList.contains("revealed")) return;
            el.classList.add("reveal-init");
            obs.observe(el);
        };
        document.querySelectorAll(".section").forEach(observe);
        const mo = new MutationObserver(() => document.querySelectorAll(".section").forEach(observe));
        mo.observe(document.body, { childList: true, subtree: true });
        return () => { mo.disconnect(); obs.disconnect(); };
    }, [onHero]);
    return null;
}
