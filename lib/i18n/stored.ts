import type { Lang } from "./config";
import { LANGS } from "./config";
import { loadDictionary } from "./load";

/**
 * Service names are saved in whatever language the customer booked in. Returns a function that
 * maps such a value back to its translation key and then into `lang`; unknown text is kept.
 */
export async function storedTranslator(lang: Lang) {
    const dicts = await Promise.all(LANGS.map((l) => loadDictionary(l.code)));
    const target = dicts[LANGS.findIndex((l) => l.code === lang)]!;
    const keys = new Map<string, string>();
    for (const dict of dicts)
        for (const [key, value] of Object.entries(dict))
            // Named keys (nav_home) are skipped: only source-string keys can be translated back to Hindi.
            if (typeof value === "string" && !/^[a-z0-9_]+$/.test(key) && !keys.has(value)) keys.set(value, key);
    return (stored: string): string => {
        const key = target[stored] !== undefined ? stored : keys.get(stored);
        if (key === undefined) return stored;
        return typeof target[key] === "string" ? target[key] : lang === "hi" ? key : stored;
    };
}
