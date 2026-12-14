"use client";
import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from "react";
import { translations, Lang } from "./translations";

type Ctx = {
    lang: Lang;
    setLang: (l: Lang) => void;
    /** Translated value for a key; falls back to Hindi, then `fallback`. Arrays (s_names etc.) are returned as-is. */
    t: (key: string, fallback?: any) => any;
};

const LangContext = createContext<Ctx>({ lang: "hi", setLang: () => {}, t: (k, f) => f ?? k });

export function LangProvider({ children }: { children: ReactNode }) {
    const [lang, setLangState] = useState<Lang>("hi");

    useEffect(() => {
        try {
            const saved = localStorage.getItem("panditji_lang") as Lang | null;
            if (saved && translations[saved]) setLangState(saved);
        } catch (e) {}
    }, []);

    useEffect(() => {
        document.documentElement.lang = lang;
    }, [lang]);

    const setLang = useCallback((l: Lang) => {
        const next: Lang = translations[l] ? l : "hi";
        setLangState(next);
        try { localStorage.setItem("panditji_lang", next); } catch (e) {}
    }, []);

    const t = useCallback(
        (key: string, fallback?: any) => translations[lang]?.[key] ?? translations.hi?.[key] ?? fallback ?? key,
        [lang]
    );

    return <LangContext.Provider value={{ lang, setLang, t }}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);
