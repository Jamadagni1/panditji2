/** Fired after any scroll-to-section so the Navbar closes its mobile menu through React state. */
export const CLOSE_MENU_EVENT = "panditji:close-menu";

export function scrollToSection(id: string) {
    const el = document.getElementById(id);
    if (el) {
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
        window.dispatchEvent(new Event(CLOSE_MENU_EVENT));
    }
}

/** Props for an in-page section link: a real href (focusable, middle-click works) that scrolls instead of jumping. */
export function sectionLinkProps(id: string) {
    return {
        href: `#${id}`,
        onClick: (e: { preventDefault: () => void }) => {
            e.preventDefault();
            scrollToSection(id);
        }
    };
}

export const WHATSAPP_NUMBER = "919413678955";
