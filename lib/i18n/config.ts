export const LANGS = [
    { code: "hi", name: "हिन्दी", font: "Noto Sans Devanagari" },
    { code: "en", name: "English", font: "Inter" },
    { code: "te", name: "తెలుగు", font: "Noto Sans Telugu" },
    { code: "ta", name: "தமிழ்", font: "Noto Sans Tamil" },
    { code: "kn", name: "ಕನ್ನಡ", font: "Noto Sans Kannada" },
    { code: "mr", name: "मराठी", font: "Noto Sans Devanagari" },
    { code: "bn", name: "বাংলা", font: "Noto Sans Bengali" },
    { code: "gu", name: "ગુજરાતી", font: "Noto Sans Gujarati" },
    { code: "ml", name: "മലയാളം", font: "Noto Sans Malayalam" },
    { code: "pa", name: "ਪੰਜਾਬੀ", font: "Noto Sans Gurmukhi" },
    { code: "or", name: "ଓଡ଼ିଆ", font: "Noto Sans Oriya" },
    { code: "as", name: "অসমীয়া", font: "Noto Sans Bengali" },
    { code: "ur", name: "اردو", font: "Noto Nastaliq Urdu" },
    { code: "ne", name: "नेपाली", font: "Noto Sans Devanagari" }
] as const;

export type Lang = (typeof LANGS)[number]["code"];
export type Tr = (source: string, vars?: Record<string, string | number>) => string;

export const DEFAULT_LANG: Lang = "hi";
export const LANG_COOKIE = "panditji_lang";

export const isLang = (value: unknown): value is Lang => LANGS.some((l) => l.code === value);
export const langInfo = (lang: Lang) => LANGS.find((l) => l.code === lang)!;
export const dirOf = (lang: Lang) => (lang === "ur" ? "rtl" : "ltr");
/** Locale for Intl number and date formatting. */
export const localeOf = (lang: Lang) => `${lang}-IN`;
export const fontHref = (lang: Lang) =>
    `https://fonts.googleapis.com/css2?family=${langInfo(lang).font.replace(/ /g, "+")}:wght@400;500;700&display=swap`;

/** "/en/books" -> "/books", "/en" -> "/". */
export const stripLang = (path: string) => {
    const [, first, ...rest] = path.split("/");
    return isLang(first) ? `/${rest.join("/")}` : path;
};
export const withLang = (lang: Lang, path: string) => `/${lang}${path === "/" ? "" : path}`;
