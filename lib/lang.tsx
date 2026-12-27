"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, ReactNode } from "react";
import { DEFAULT_LANG, LANG_COOKIE, Lang, Tr, dirOf, fontHref, langInfo, stripLang, withLang } from "./i18n/config";
import { Dictionary, loadDictionary } from "./i18n/load";
import { biOf } from "./i18n/bi";

type Ctx = {
    lang: Lang;
    setLang: (l: Lang) => void;
    /** Value for a dictionary key, else `fallback`. Arrays (s_names etc.) are returned as-is. */
    t: (key: string, fallback?: any) => any;
    /** Translation of a source string, keyed by the string itself; `{name}` placeholders are filled from `vars`. */
    tr: Tr;
    /** For inline Hindi/English pairs, see biOf. */
    bi: ReturnType<typeof biOf>;
};

const LangContext = createContext<Ctx>({ lang: DEFAULT_LANG, setLang: () => {}, t: (k, f) => f ?? k, tr: (s) => s, bi: (hi) => hi });

export function LangProvider({ lang, dict, children }: { lang: Lang; dict: Dictionary; children: ReactNode }) {
    const [current, setCurrent] = useState({ lang, dict });
    const requested = useRef(lang);

    useEffect(() => {
        requested.current = lang;
        setCurrent({ lang, dict });
    }, [lang, dict]);

    useEffect(() => {
        const root = document.documentElement;
        root.lang = current.lang;
        root.dir = dirOf(current.lang);
        root.style.setProperty("--script-font", `'${langInfo(current.lang).font}'`);
        document.cookie = `${LANG_COOKIE}=${current.lang}; path=/; max-age=31536000; samesite=lax`;
    }, [current.lang]);

    // Swaps the dictionary and URL in place, so the page does not reload and form input is kept.
    const setLang = useCallback((next: Lang) => {
        requested.current = next;
        loadDictionary(next)
            .then((loaded) => {
                if (requested.current !== next) return;
                setCurrent({ lang: next, dict: loaded });
                const { pathname, search, hash } = window.location;
                window.history.replaceState(null, "", withLang(next, stripLang(pathname)) + search + hash);
            })
            .catch((error) => console.error("language load failed", error));
    }, []);

    const t = useCallback((key: string, fallback?: any) => current.dict[key] ?? fallback ?? key, [current.dict]);

    const tr = useCallback<Tr>(
        (source, vars) => {
            const value = current.dict[source];
            const text = typeof value === "string" ? value : source;
            return vars ? text.replace(/\{(\w+)\}/g, (match, name) => String(vars[name] ?? match)) : text;
        },
        [current.dict]
    );

    const bi = useMemo(() => biOf(current.lang, current.dict), [current]);

    return (
        <LangContext.Provider value={{ lang: current.lang, setLang, t, tr, bi }}>
            <link rel="stylesheet" href={fontHref(current.lang)} precedence="default" />
            {children}
        </LangContext.Provider>
    );
}

export const useLang = () => useContext(LangContext);
