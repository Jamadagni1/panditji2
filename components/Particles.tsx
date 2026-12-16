"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { stripLang } from "@/lib/i18n/config";

type Particle = { x: number; y: number; vx: number; vy: number; radius: number; alpha: number };

export default function Particles() {
    const ref = useRef<HTMLCanvasElement>(null);
    const pathname = usePathname();
    const enabled = stripLang(pathname) !== "/"; // home uses the video background
    useEffect(() => {
        if (!enabled) return;
        const canvas = ref.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        let w = 0, h = 0, raf = 0;
        let particles: Particle[] = [];

        const render = () => {
            ctx.clearRect(0, 0, w, h);
            for (const p of particles) {
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(253, 203, 110, ${p.alpha})`;
                ctx.fill();
            }
        };
        const setSize = () => {
            w = window.innerWidth;
            h = window.innerHeight;
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            render();
        };
        const tick = () => {
            for (const p of particles) {
                p.x += p.vx;
                p.y += p.vy;
                if (p.x < 0 || p.x > w) p.vx *= -1;
                if (p.y < 0 || p.y > h) p.vy *= -1;
            }
            render();
            raf = requestAnimationFrame(tick);
        };
        const start = () => {
            if (reduceMotion || raf || document.hidden) return;
            raf = requestAnimationFrame(tick);
        };
        const stop = () => {
            cancelAnimationFrame(raf);
            raf = 0;
        };
        const onVisibility = () => (document.hidden ? stop() : start());

        setSize();
        particles = Array.from({ length: 100 }, () => ({
            x: Math.random() * w,
            y: Math.random() * h,
            vx: (Math.random() - 0.5) * 0.5,
            vy: (Math.random() - 0.5) * 0.5,
            radius: Math.random() * 2 + 1,
            alpha: Math.random() * 0.3 + 0.2
        }));
        render();
        window.addEventListener("resize", setSize);
        document.addEventListener("visibilitychange", onVisibility);
        start();
        return () => {
            stop();
            window.removeEventListener("resize", setSize);
            document.removeEventListener("visibilitychange", onVisibility);
        };
    }, [enabled]);
    if (!enabled) return null;
    return <canvas id="particles" ref={ref} aria-hidden="true" />;
}
