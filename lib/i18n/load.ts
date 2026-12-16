import type { Lang } from "./config";

export type Dictionary = Record<string, any>;

const files: Record<Lang, () => Promise<{ default: Dictionary }>> = {
    hi: () => import("./dict/hi.json"),
    en: () => import("./dict/en.json"),
    te: () => import("./dict/te.json"),
    ta: () => import("./dict/ta.json"),
    kn: () => import("./dict/kn.json"),
    mr: () => import("./dict/mr.json"),
    bn: () => import("./dict/bn.json"),
    gu: () => import("./dict/gu.json"),
    ml: () => import("./dict/ml.json"),
    pa: () => import("./dict/pa.json"),
    "or": () => import("./dict/or.json"),
    "as": () => import("./dict/as.json"),
    ur: () => import("./dict/ur.json"),
    ne: () => import("./dict/ne.json")
};

/** Missing keys fall back to English, then Hindi. Hindi skips English: untranslated text is already written in it. */
export async function loadDictionary(lang: Lang): Promise<Dictionary> {
    const chain: Lang[] = lang === "hi" ? ["hi"] : ["hi", "en", lang];
    const dicts = await Promise.all(chain.map((l) => files[l]()));
    return Object.assign({}, ...dicts.map((d) => d.default));
}
