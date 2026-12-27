import type { Lang } from "./config";
import type { Dictionary } from "./load";

/**
 * For text written inline as a Hindi/English pair. Other languages are looked up by the Hindi
 * source string and fall back to English. `{name}` placeholders are filled from `vars`.
 */
export const biOf =
    (lang: Lang, dict: Dictionary) =>
    (hi: string, en: string, vars?: Record<string, string | number>): string => {
        const text = lang === "hi" ? hi : typeof dict[hi] === "string" ? (dict[hi] as string) : en;
        return vars ? text.replace(/\{(\w+)\}/g, (match, name) => String(vars[name] ?? match)) : text;
    };
