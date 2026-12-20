"use client";

import { useLang } from "@/lib/lang";
import { useSiteConfig } from "@/lib/site-config";
import { sectionLinkProps } from "@/lib/utils";

/** Sticky mobile-only quick-action bar (Call, WhatsApp, Book). Hidden above 768px via CSS. */
export default function MobileBar() {
    const { tr } = useLang();
    const { phone_tel, whatsapp } = useSiteConfig();

    const waHref = `https://wa.me/${whatsapp}?text=${encodeURIComponent(tr("नमस्ते! मुझे पूजा बुकिंग के बारे में जानकारी चाहिए।"))}`;

    return (
        <nav className="mobile-bar" aria-label={tr("त्वरित संपर्क")}>
            <a href={`tel:${phone_tel}`} className="mobile-bar-btn mobile-bar-call">
                <i className="fas fa-phone" aria-hidden="true"></i>
                <span>{tr("कॉल करें")}</span>
            </a>
            <a href={waHref} target="_blank" rel="noopener noreferrer" className="mobile-bar-btn mobile-bar-wa">
                <i className="fab fa-whatsapp" aria-hidden="true"></i>
                <span>{tr("WhatsApp")}</span>
            </a>
            <a className="mobile-bar-btn mobile-bar-book" {...sectionLinkProps("booking")}>
                <i className="fas fa-calendar-check" aria-hidden="true"></i>
                <span>{tr("बुक करें")}</span>
            </a>
        </nav>
    );
}
