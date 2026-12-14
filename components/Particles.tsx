"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

type Particle = { x: number; y: number; vx: number; vy: number; radius: number; alpha: number };

export default function Particles() {
    const ref = useRef<HTMLCanvasElement>(null);
    const pathname = usePathname();
    const enabled = pathname !== "/"; // home uses the video background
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