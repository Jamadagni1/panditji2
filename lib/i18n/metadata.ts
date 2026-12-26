import type { Metadata } from "next";
import { selectRows } from "@/lib/supabase";
import { DEFAULT_LANG, LANGS, isLang, withLang } from "./config";
import { loadDictionary } from "./load";

const PATH_RE = /^\/[a-z0-9/_-]{0,199}$/;

/** Admin title and description for a language-less path (seo_meta). Empty fields mean "no override". */
async function seoOverride(path: string): Promise<{ title?: string; descr?: string }> {
    if (!PATH_RE.test(path)) return {};
    try {
        const rows = await selectRows<{ title: string; descr: string }>("seo_meta", `select=title,descr&path=eq.${encodeURIComponent(path)}&limit=1`, 60);
        return { title: rows[0]?.title?.trim() || undefined, descr: rows[0]?.descr?.trim() || undefined };
    } catch (error) {
        console.error("seo_meta fallback", error);
        return {};
    }
}

/** Translated title and description plus hreflang links for one route. seo_meta overrides both when set. */
export async function pageMetadata(lang: string, path: string, title: string, description?: string): Promise<Metadata> {
    const code = isLang(lang) ? lang : DEFAULT_LANG;
    const [dict, seo] = await Promise.all([loadDictionary(code), seoOverride(path)]);
    const finalDescription = seo.descr ?? (description ? dict[description] ?? description : undefined);
    return {
        title: seo.title ?? dict[title] ?? title,
        ...(finalDescription && { description: finalDescription }),
        alternates: {
            canonical: withLang(code, path),
            languages: Object.fromEntries(LANGS.map((l) => [l.code, withLang(l.code, path)]))
        }
    };
}
