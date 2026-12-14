"use client";
import { useLang } from "@/lib/lang";

/**
 * Port of script.js changeLang(): translations are applied by DOM position across all
 * elements sharing a class (e.g. every `.s_name`), so the k-th element takes list[k].
 * Hindi keeps the original markup text, matching the page as first served.
 */
export function useLocalized() {
    const { lang, t } = useLang();
    return (key: string, index: number, original: string): string => {
        if (lang === "hi") return original;
        const list = t(key, []) as string[];
        return list[index] || original;
    };
}
