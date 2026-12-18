import { PANDITS, PUJA_CARDS, SANSKAARS, SANSKAAR_OPTIONS } from "@/components/home/data";

/** Site-wide values the admin can change (stored in site_settings under "site_config"). */
export type SiteConfig = {
    phone_tel: string;
    phone_display: string;
    whatsapp: string;
    email: string;
    facebook: string;
    instagram: string;
    youtube: string;
    stat1: string;
    stat2: string;
    video_url: string;
};

export const DEFAULT_CONFIG: SiteConfig = {
    phone_tel: "+919413678955",
    phone_display: "+91 9413 6789 55",
    whatsapp: "919413678955",
    email: "info@panditjiseva.com",
    facebook: "#",
    instagram: "#",
    youtube: "#",
    stat1: "2K",
    stat2: "151",
    video_url: "/videos/home-page-video.mp4"
};

export type PujaCard = { tag: string; name: string; desc: string };
export type Sanskaar = { name: string; desc: string };
export type HomePandit = { avatar: string; name: string; rating: string; desc: string };

/** The home page lists. `fromDb` is false while the built-in (translated) lists are in use. */
export type HomeContent = {
    pujas: PujaCard[];
    sanskaars: Sanskaar[];
    pandits: HomePandit[];
    sanskaarOptions: [string, string][];
};

export const DEFAULT_HOME: HomeContent = {
    pujas: PUJA_CARDS,
    sanskaars: SANSKAARS,
    pandits: PANDITS,
    sanskaarOptions: SANSKAAR_OPTIONS
};

/** Admin form for SiteConfig. `kind` picks the validation. */
export const CONFIG_FIELDS: { name: keyof SiteConfig; label: string; help?: string; kind: "tel" | "digits" | "email" | "link" | "short" }[] = [
    { name: "phone_tel", label: "Call button number", help: "With country code, e.g. +919413678955", kind: "tel" },
    { name: "phone_display", label: "Phone shown in footer", help: "e.g. +91 9413 6789 55", kind: "short" },
    { name: "whatsapp", label: "WhatsApp number (booking messages go here)", help: "Digits only with country code, e.g. 919413678955", kind: "digits" },
    { name: "email", label: "Contact email", kind: "email" },
    { name: "facebook", label: "Facebook link", help: "https://… (or # to keep it inactive)", kind: "link" },
    { name: "instagram", label: "Instagram link", kind: "link" },
    { name: "youtube", label: "YouTube link", kind: "link" },
    { name: "stat1", label: "Hero counter 1", help: "e.g. 2K (label text is under Site texts: stat_pooja)", kind: "short" },
    { name: "stat2", label: "Hero counter 2", help: "e.g. 151 (label: stat_pandits)", kind: "short" },
    { name: "video_url", label: "Home background video URL", help: "/videos/home-page-video.mp4 or an https:// .mp4 link", kind: "link" }
];
