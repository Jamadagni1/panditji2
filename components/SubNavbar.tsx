"use client";
import Link from "@/components/LocalLink";
import { ReactNode } from "react";
import { useLang } from "@/lib/lang";

/** Simple sub-page navbar: logo -> home, plus optional extra links (children = <li> items). Default shows "back to home". */
export default function SubNavbar({ children }: { children?: ReactNode }) {
    const { t } = useLang();
    return (
        <nav className="navbar">
            <div className="nav-container">
                <Link href="/" className="logo">
                    <i className="fas fa-om"></i> <span className="brand-name">{t("nav_brand")}</span>
                </Link>
                <ul className="nav-menu">
                    {children ?? (
                        <li><Link className="nav-link" href="/">{t("nav_back")}</Link></li>
                    )}
                </ul>
            </div>
        </nav>
    );
}
