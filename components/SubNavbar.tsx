"use client";
import Link from "@/components/LocalLink";
import { ReactNode, useEffect, useState } from "react";
import { useLang } from "@/lib/lang";
import { LANGS, langInfo } from "@/lib/i18n/config";

/** Simple sub-page navbar: logo -> home, optional extra links (children = <li> items), and language switcher. Default shows "back to home". */
export default function SubNavbar({ children }: { children?: ReactNode }) {
    const { lang, setLang, t, tr } = useLang();
    const [menuOpen, setMenuOpen] = useState(false);
    const [langOpen, setLangOpen] = useState(false);

    useEffect(() => {
        const closeOnOutside = (e: MouseEvent) => {
            const target = e.target as Element;
            if (!target.closest(".lang-selector")) setLangOpen(false);
            if (!target.closest(".navbar")) setMenuOpen(false);
        };
        const closeOnEscape = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setMenuOpen(false);
                setLangOpen(false);
            }
        };
        window.addEventListener("click", closeOnOutside);
        window.addEventListener("keydown", closeOnEscape);
        return () => {
            window.removeEventListener("click", closeOnOutside);
            window.removeEventListener("keydown", closeOnEscape);
        };
    }, []);

    return (
        <nav className="navbar">
            <div className="nav-container">
                <Link href="/" className="logo">
                    <i className="fas fa-om" aria-hidden="true"></i> <span className="brand-name">{t("nav_brand")}</span>
                </Link>
                <button
                    type="button"
                    className="mobile-menu"
                    aria-label={tr("मेनू")}
                    aria-expanded={menuOpen}
                    aria-controls="subNavMenu"
                    onClick={() => {
                        setMenuOpen((o) => !o);
                        setLangOpen(false);
                    }}
                >
                    <i className={menuOpen ? "fas fa-times" : "fas fa-bars"} aria-hidden="true"></i>
                </button>
                <ul
                    className={`nav-menu${menuOpen ? " active" : ""}`}
                    id="subNavMenu"
                    onClick={(e) => {
                        const target = e.target as Element;
                        if (target.closest(".lang-current")) return;
                        if (target.closest("a, button")) {
                            setMenuOpen(false);
                            setLangOpen(false);
                        }
                    }}
                >
                    {children ?? (
                        <li><Link className="nav-link" href="/">{t("nav_back")}</Link></li>
                    )}
                    <li className="lang-item">
                        <div className="lang-selector">
                            <button
                                type="button"
                                className="lang-current"
                                aria-label={`${tr("भाषा चुनें")}: ${langInfo(lang).name}`}
                                aria-haspopup="true"
                                aria-expanded={langOpen}
                                aria-controls="subLangDropdown"
                                onClick={() => setLangOpen((o) => !o)}
                            >
                                <i className="fas fa-globe" aria-hidden="true"></i>
                                <span>{langInfo(lang).name}</span>
                                <i className="fas fa-chevron-down" aria-hidden="true"></i>
                            </button>
                            <ul className={`lang-dropdown${langOpen ? " active" : ""}`} id="subLangDropdown">
                                {LANGS.map((opt) => (
                                    <li key={opt.code}>
                                        <button
                                            type="button"
                                            lang={opt.code}
                                            aria-pressed={lang === opt.code}
                                            onClick={() => {
                                                setLang(opt.code);
                                                setLangOpen(false);
                                                setMenuOpen(false);
                                            }}
                                        >
                                            {opt.name}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </li>
                </ul>
            </div>
        </nav>
    );
}
