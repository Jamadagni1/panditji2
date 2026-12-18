import { loadDictionary } from "@/lib/i18n/load";
import type { Lang } from "@/lib/i18n/config";

export type TextEntry = { key: string; base: string; hint: string };

const isId = (key: string) => /^[a-z0-9_]+$/.test(key);

/**
 * Every editable text of one language: key -> built-in value.
 * Hindi is the source language: sentences are their own key, and id keys missing from hi.json
 * (hero_h1, stat_pooja...) have their Hindi text only in the code, so their base is "" with the English as a hint.
 */
export async function baseTexts(lang: Lang): Promise<Record<string, string>> {
    return Object.fromEntries((await textEntries(lang)).map((e) => [e.key, e.base]));
}

export async function textEntries(lang: Lang): Promise<TextEntry[]> {
    if (lang !== "hi") {
        const dict = await loadDictionary(lang);
        return Object.entries(dict)
            .filter(([, v]) => typeof v === "string")
            .map(([key, base]) => ({ key, base: base as string, hint: "" }));
    }
    const [hi, en] = await Promise.all([loadDictionary("hi"), loadDictionary("en")]);
    const out: TextEntry[] = Object.entries(hi)
        .filter(([, v]) => typeof v === "string")
        .map(([key, base]) => ({ key, base: base as string, hint: "" }));
    for (const [key, value] of Object.entries(en)) {
        if (typeof value !== "string" || key in hi) continue;
        out.push(isId(key) ? { key, base: "", hint: value } : { key, base: key, hint: "" });
    }
    return out;
}

/** Id-style keys (page elements) first, then sentences. */
export const sortEntries = (entries: TextEntry[]) =>
    [...entries].sort((a, b) => Number(isId(b.key)) - Number(isId(a.key)));
