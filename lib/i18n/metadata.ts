import type { Metadata } from "next";
import { DEFAULT_LANG, LANGS, isLang, withLang } from "./config";
import { loadDictionary } from "./load";

/** Translated title and description plus hreflang links for one route. */
export async function pageMetadata(lang: string, path: string, title: string, description?: string): Promise<Metadata> {
    const code = isLang(lang) ? lang : DEFAULT_LANG;
    const dict = await loadDictionary(code);
    return {
        title: dict[title] ?? title,
        ...(description && { description: dict[description] ?? description }),
        alternates: {
            canonical: withLang(code, path),
            languages: Object.fromEntries(LANGS.map((l) => [l.code, withLang(l.code, path)]))
        }
    };
}
