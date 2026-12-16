"use client";
import Link from "@/components/LocalLink";
import AuthLink from "@/components/AuthLink";
import { useEffect, useState } from "react";
import { useLang } from "@/lib/lang";
import { CLOSE_MENU_EVENT, sectionLinkProps } from "@/lib/utils";
import { LANGS, langInfo } from "@/lib/i18n/config";

const MORE_ITEMS = [
    { href: "/naamin", icon: "fas fa-baby", id: "more_naamin", fallback: "नामकरण सेवा (Naamin)" },
    { href: "/shastra", icon: "fas fa-om", id: "more_shastra", fallback: "शास्त्र प्रशिक्षण" },
    { href: "/yoga", icon: "fas fa-leaf", id: "more_yoga", fallback: "पर्सनल योग ट्रेनर" },
    { href: "/samagri", icon: "fas fa-shopping-basket", id: "more_samagri", fallback: "पूजा सामग्री" },
    { href: "/panchang", icon: "fas fa-calendar-alt", id: "more_panchang", fallback: "पंचांग 2026" },
    { href: "/horoscope", icon: "fas fa-star", id: "more_horoscope", fallback: "राशिफल" },
    { href: "/astrology", icon: "fas fa-gem", id: "more_astrology", fallback: "ज्योतिष परामर्श" },
    { href: "/books", icon: "fas fa-book-open", id: "more_books", fallback: "धर्म ग्रंथ" },
    { href: "/gallery", icon: "fas fa-images", id: "more_gallery", fallback: "गैलरी" },
    { href: "/tools", icon: "fas fa-tools", id: "more_tools", fallback: "पूजा टूल्स" },
    { href: "/anubhav", icon: "fas fa-spa", id: "more_anubhav", fallback: "वैदिक अनुभव केंद्र" }
];

export default function Navbar() {
    const { lang, setLang, t, tr } = useLang();
    const [menuOpen, setMenuOpen] = useState(false);
    const [moreOpen, setMoreOpen] = useState(false);
    const [langOpen, setLangOpen] = useState(false);

    useEffect(() => {
        const closeOnOutsideClick = (e: MouseEvent) => {
            const target = e.target as Element;
            if (!target.closest(".lang-selector")) setLangOpen(false);
            if (!target.closest(".dropdown")) setMoreOpen(false);
            if (!target.closest(".navbar")) setMenuOpen(false);
        };
        const closeAll = () => {
            setMenuOpen(false);
            setMoreOpen(false);
            setLangOpen(false);
        };
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") closeAll();
        };
        window.addEventListener("click", closeOnOutsideClick);
        window.addEventListener(CLOSE_MENU_EVENT, closeAll);
        window.addEventListener("keydown", onKeyDown);
        return () => {
            window.removeEventListener("click", closeOnOutsideClick);
            window.removeEventListener(CLOSE_MENU_EVENT, closeAll);
            window.removeEventListener("keydown", onKeyDown);
        };
    }, []);

    return (
        <nav className="navbar">
            <div className="nav-container">
                <a className="logo" {...sectionLinkProps("hero")}>
                    <i className="fas fa-om"></i> <span className="brand-name" id="nav_brand">{t("nav_brand", "पंडितजी सेवा")}</span>
                </a>

                <button
                    type="button"
                    className="mobile-menu"
                    aria-label={tr("मेनू")}
                    aria-expanded={menuOpen}
                    aria-controls="navMenu"
                    onClick={() => setMenuOpen((o) => !o)}
                >
                    <i className="fas fa-bars"></i>
                </button>

                <ul className={`nav-menu${menuOpen ? " active" : ""}`} id="navMenu">
                    <li><a className="nav-link active" id="nav_home" {...sectionLinkProps("hero")}>{t("nav_home", "होम")}</a></li>
                    <li><a className="nav-link" id="nav_services" {...sectionLinkProps("puja-paath")}>{t("nav_services", "सेवाएं")}</a></li>
                    <li><a className="nav-link" id="nav_pandits" {...sectionLinkProps("pandits")}>{t("nav_pandits", "पंडित")}</a></li>

                    <li className={`dropdown${moreOpen ? " open" : ""}`}>
                        <button
                            type="button"
                            className="nav-link dropbtn"
                            id="nav_more"
                            aria-haspopup="true"
                            aria-expanded={moreOpen}
                            onClick={() => setMoreOpen((o) => !o)}
                        >
                            {t("nav_more", "अधिक")} <i className="fas fa-chevron-down"></i>
                        </button>
                        <div className="dropdown-content">
                            {MORE_ITEMS.map((item) => (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => {
                                        setMenuOpen(false);
                                        setMoreOpen(false);
                                    }}
                                >
                                    <i className={item.icon}></i> <span id={item.id}>{t(item.id, item.fallback)}</span>
                                </Link>
                            ))}
                        </div>
                    </li>

                    <li><a className="nav-link" id="nav_booking" {...sectionLinkProps("booking")}>{t("nav_booking", "बुकिंग")}</a></li>
                    <AuthLink />

                    <li className="nav-naamin-wrap">
                        <a
                            className="nav-naamin-btn"
                            href="https://naamin.com"
                            target="_blank"
                            rel="noopener noreferrer"
                            data-tooltip="amazing naming services, check once"
                            aria-label="Naamin - amazing naming services, check once"
                        >
                            <i className="fas fa-wand-sparkles"></i> Naamin
                        </a>
                    </li>

                    <li className="lang-item">
                        <div className="lang-selector">
                            <button
                                type="button"
                                className="lang-current"
                                aria-haspopup="true"
                                aria-expanded={langOpen}
                                onClick={() => setLangOpen((o) => !o)}
                            >
                                <i className="fas fa-globe"></i>
                                <span>{langInfo(lang).name}</span>
                                <i className="fas fa-chevron-down"></i>
                            </button>
                            <ul className={`lang-dropdown${langOpen ? " active" : ""}`} id="langDropdown">
                                {LANGS.map((opt) => (
                                    <li key={opt.code}>
                                        <button
                                            type="button"
                                            lang={opt.code}
                                            aria-pressed={lang === opt.code}
                                            onClick={() => {
                                                setLang(opt.code);
                                                setLangOpen(false);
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
