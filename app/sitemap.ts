import type { MetadataRoute } from "next";
import { DEFAULT_LANG, LANGS, withLang } from "@/lib/i18n/config";
import { FALLBACK_SERVICES, SEO_LANDING_PAGES } from "@/lib/marketplace-data";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://panditjiseva.in").replace(/\/$/, "");

const CORE_ROUTES: { path: string; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"]; priority: number }[] = [
    { path: "/", changeFrequency: "daily", priority: 1.0 },
    { path: "/pandit-booking", changeFrequency: "weekly", priority: 0.95 },
    { path: "/pandit-register", changeFrequency: "monthly", priority: 0.8 },
    { path: "/online-puja", changeFrequency: "weekly", priority: 0.95 },
    { path: "/services", changeFrequency: "weekly", priority: 0.9 },
    { path: "/categories", changeFrequency: "weekly", priority: 0.85 },
    { path: "/courses", changeFrequency: "weekly", priority: 0.85 },
    { path: "/astrology", changeFrequency: "weekly", priority: 0.85 },
    { path: "/kundli-matching", changeFrequency: "weekly", priority: 0.85 },
    { path: "/samagri", changeFrequency: "weekly", priority: 0.85 },
    { path: "/events", changeFrequency: "weekly", priority: 0.8 },
    { path: "/pilgrimage", changeFrequency: "weekly", priority: 0.8 },
    { path: "/yoga", changeFrequency: "monthly", priority: 0.75 },
    { path: "/shastra", changeFrequency: "monthly", priority: 0.75 },
    { path: "/books", changeFrequency: "monthly", priority: 0.75 },
    { path: "/panchang", changeFrequency: "daily", priority: 0.85 },
    { path: "/horoscope", changeFrequency: "daily", priority: 0.8 },
    { path: "/tools", changeFrequency: "monthly", priority: 0.7 },
    { path: "/naamin", changeFrequency: "monthly", priority: 0.7 },
    { path: "/gallery", changeFrequency: "monthly", priority: 0.6 },
    { path: "/anubhav", changeFrequency: "weekly", priority: 0.7 },
    { path: "/about", changeFrequency: "monthly", priority: 0.7 },
    { path: "/become-a-partner", changeFrequency: "monthly", priority: 0.75 },
    { path: "/vendor", changeFrequency: "monthly", priority: 0.7 },
    { path: "/contact", changeFrequency: "monthly", priority: 0.65 },
    { path: "/support", changeFrequency: "monthly", priority: 0.65 },
    { path: "/faq", changeFrequency: "monthly", priority: 0.75 },
    { path: "/track-booking", changeFrequency: "monthly", priority: 0.6 },
    { path: "/terms", changeFrequency: "yearly", priority: 0.4 },
    { path: "/privacy", changeFrequency: "yearly", priority: 0.4 },
    { path: "/refund-policy", changeFrequency: "yearly", priority: 0.45 },
    { path: "/shipping-policy", changeFrequency: "yearly", priority: 0.45 }
];

function buildAlternates(path: string) {
    const languages: Record<string, string> = {};
    for (const l of LANGS) {
        languages[l.code] = `${SITE_URL}${withLang(l.code, path)}`;
    }
    languages["x-default"] = `${SITE_URL}${withLang(DEFAULT_LANG, path)}`;
    return { languages };
}

export default function sitemap(): MetadataRoute.Sitemap {
    const lastModified = new Date();
    const entries: MetadataRoute.Sitemap = [];

    for (const route of CORE_ROUTES) {
        const alternates = buildAlternates(route.path);
        for (const lang of LANGS) {
            entries.push({
                url: `${SITE_URL}${withLang(lang.code, route.path)}`,
                lastModified,
                changeFrequency: route.changeFrequency,
                priority: route.priority,
                alternates
            });
        }
    }

    for (const service of FALLBACK_SERVICES) {
        const path = `/services/${service.slug}`;
        const alternates = buildAlternates(path);
        for (const lang of LANGS) {
            entries.push({
                url: `${SITE_URL}${withLang(lang.code, path)}`,
                lastModified,
                changeFrequency: "weekly",
                priority: 0.8,
                alternates
            });
        }
    }

    for (const page of SEO_LANDING_PAGES) {
        const path = `/puja/${page.slug}`;
        const alternates = buildAlternates(path);
        for (const lang of LANGS) {
            entries.push({
                url: `${SITE_URL}${withLang(lang.code, path)}`,
                lastModified,
                changeFrequency: "weekly",
                priority: 0.85,
                alternates
            });
        }
    }

    return entries;
}
