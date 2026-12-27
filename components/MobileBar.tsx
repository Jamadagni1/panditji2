"use client";

import { track } from "@/lib/analytics";
import { useLang } from "@/lib/lang";
import { useSiteConfig } from "@/lib/site-config";
import { sectionLinkProps } from "@/lib/utils";

/** Quick contact: a sticky bar on mobile (Call, WhatsApp, Book) and a floating Call and WhatsApp pair on desktop. Sizes are set in globals.css. */
export default function MobileBar() {
    const { tr } = useLang();
    const { phone_tel, whatsapp } = useSiteConfig();

    const waHref = `https://wa.me/${whatsapp}?text=${encodeURIComponent(tr("नमस्ते! मुझे पूजा बुकिंग के बारे में जानकारी चाहिए।"))}`;
    const book = sectionLinkProps("booking");

    return (
        <>
            <nav className="mobile-bar" aria-label={tr("त्वरित संपर्क")}>
                <a href={`tel:${phone_tel}`} className="mobile-bar-btn mobile-bar-call" onClick={() => track("call_click", { location: "mobile_bar" })}>
                    <i className="fas fa-phone" aria-hidden="true"></i>
                    <span>{tr("कॉल करें")}</span>
                </a>
                <a href={waHref} target="_blank" rel="noopener noreferrer" className="mobile-bar-btn mobile-bar-wa" onClick={() => track("whatsapp_click", { location: "mobile_bar" })}>
                    <i className="fab fa-whatsapp" aria-hidden="true"></i>
                    <span>{tr("WhatsApp")}</span>
                </a>
                <a
                    className="mobile-bar-btn mobile-bar-book"
                    {...book}
                    onClick={(e) => {
                        track("book_click", { location: "mobile_bar" });
                        book.onClick(e);
                    }}
                >
                    <i className="fas fa-calendar-check" aria-hidden="true"></i>
                    <span>{tr("बुक करें")}</span>
                </a>
            </nav>
            <div className="float-contact">
                <a href={`tel:${phone_tel}`} className="float-contact-btn float-contact-call" aria-label={tr("कॉल करें")} title={tr("कॉल करें")} onClick={() => track("call_click", { location: "float" })}>
                    <i className="fas fa-phone" aria-hidden="true"></i>
                </a>
                <a href={waHref} target="_blank" rel="noopener noreferrer" className="float-contact-btn float-contact-wa" aria-label={tr("WhatsApp")} title={tr("WhatsApp")} onClick={() => track("whatsapp_click", { location: "float" })}>
                    <i className="fab fa-whatsapp" aria-hidden="true"></i>
                </a>
            </div>
        </>
    );
}
