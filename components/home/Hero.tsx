"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Reveal from "@/components/Reveal";
import { useLang } from "@/lib/lang";
import { sectionLinkProps } from "@/lib/utils";

const STAT_TARGETS = ["2K", "151"];

export default function Hero() {
    const { t } = useLang();
    const [counts, setCounts] = useState<string[]>(STAT_TARGETS);
    const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

    useEffect(() => () => timers.current.forEach(clearTimeout), []);

    /** Port of script.js animateCounters(): counts up to each data-target, then restores the label. */
    const animateCounters = useCallback(() => {
        timers.current.forEach(clearTimeout);
        timers.current = [];

        STAT_TARGETS.forEach((rawTarget, i) => {
            const isK = /k$/i.test(rawTarget);
            const numericPart = parseFloat(rawTarget.replace(/k$/i, ""));
            if (Number.isNaN(numericPart)) return;

            const target = numericPart * (isK ? 1000 : 1);
            const step = Math.max(1, target / 50);
            let count = 0;

            const update = () => {
                if (count < target) {
                    count = Math.min(target, count + step);
                    const text = Math.ceil(count).toLocaleString() + (isK ? "K" : "");
                    setCounts((prev) => prev.map((v, j) => (j === i ? text : v)));
                    timers.current.push(setTimeout(update, 30));
                } else {
                    setCounts((prev) => prev.map((v, j) => (j === i ? rawTarget : v)));
                }
            };