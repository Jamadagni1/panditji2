import { selectRows } from "@/lib/supabase";
import { getTemples } from "@/lib/temple-content";
import { ALL_CATEGORIES, FALLBACK_SERVICES } from "@/lib/marketplace-data";
import type { TempleItem } from "@/lib/online-puja-data";

export type HomeBanner = { id: string; kind: "banner" | "festival" | "announcement"; title: string; subtitle: string; imageUrl: string | null; link: string };
export type HomeVendor = { id: string; name: string; category: string; city: string; rating: number; bio: string; photoUrl: string | null };
export type HomeService = { slug: string; name: string; tag: string; pricePaise: number; photoUrl: string | null };
export type HomeReview = { id: string; name: string; city: string; rating: number; body: string };
export type HomeCategory = { slug: string; name: string };
export type HomeLive = {
    banners: HomeBanner[];
    vendors: HomeVendor[];
    services: HomeService[];
    reviews: HomeReview[];
    temples: TempleItem[];
    cities: string[];
    categories: HomeCategory[];
};

const TTL = 60;

/** Today's date in India, YYYY-MM-DD, for the banner date window. */
const todayIst = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

/** Only same-site paths or https links are rendered. */
const safeLink = (value: string) => (/^(\/(?!\/)|https:\/\/)/.test(value) ? value : "");
const safeImage = (value: string | null) => (value && value.startsWith("https://") ? value : null);

/** Rows from Supabase, or the fallback (empty list hides the section) when the table is unreachable. */
async function load<Row, Item>(table: string, query: string, map: (row: Row) => Item, fallback: Item[]): Promise<Item[]> {
    try {
        return (await selectRows<Row>(table, query, TTL)).map(map);
    } catch (error) {
        console.error(`home ${table} fallback`, error);
        return fallback;
    }
}

export async function loadHomeLive(): Promise<HomeLive> {
    const day = todayIst();
    const [banners, vendors, services, cityRows, reviews, categories, temples] = await Promise.all([
        load<{ id: string; kind: HomeBanner["kind"]; title: string; subtitle: string; image_url: string | null; link: string }, HomeBanner>(
            "banners",
            `select=id,kind,title,subtitle,image_url,link&active=eq.true&and=(or(starts_at.is.null,starts_at.lte.${day}),or(ends_at.is.null,ends_at.gte.${day}))&order=sort_order.asc,created_at.desc&limit=20`,
            (r) => ({ id: r.id, kind: r.kind, title: r.title, subtitle: r.subtitle, imageUrl: safeImage(r.image_url), link: safeLink(r.link) }),
            []
        ),
        load<{ id: string; name: string; category: string; city: string; rating: number | string; bio: string; photo_url: string | null }, HomeVendor>(
            "vendors",
            "select=id,name,category,city,rating,bio,photo_url&status=eq.approved&active=eq.true&featured=eq.true&order=rating.desc,created_at.asc&limit=6",
            (r) => ({ id: r.id, name: r.name, category: r.category, city: r.city, rating: Number(r.rating), bio: r.bio, photoUrl: safeImage(r.photo_url) }),
            []
        ),
        load<{ slug: string; name: string; tag: string; price_paise: number; photo_url: string | null }, HomeService>(
            "service_catalog",
            "select=slug,name,tag,price_paise,photo_url&active=eq.true&approval_status=eq.approved&order=rating.desc,created_at.asc&limit=6",
            (r) => ({ slug: r.slug, name: r.name, tag: r.tag, pricePaise: r.price_paise, photoUrl: safeImage(r.photo_url) }),
            []
        ),
        load<{ cities: string[] }, string[]>(
            "service_catalog",
            "select=cities&active=eq.true&approval_status=eq.approved&limit=500",
            (r) => r.cities ?? [],
            []
        ),
        load<{ id: string; name: string; city: string | null; rating: number; body: string }, HomeReview>(
            "reviews",
            "select=id,name,city,rating,body&approved=eq.true&order=created_at.desc&limit=6",
            (r) => ({ id: r.id, name: r.name, city: r.city ?? "", rating: r.rating, body: r.body }),
            []
        ),
        load<{ slug: string; name: string }, HomeCategory>(
            "categories",
            "select=slug,name&active=eq.true&order=sort_order.asc&limit=50",
            (r) => ({ slug: r.slug, name: r.name }),
            ALL_CATEGORIES.map((c) => ({ slug: c.slug, name: c.name }))
        ),
        getTemples()
    ]);

    const liveCities = [...new Set(cityRows.flat().map((c) => c.trim()).filter(Boolean))];
    const cities = (liveCities.length ? liveCities : [...new Set(FALLBACK_SERVICES.flatMap((s) => s.cities))]).sort((a, b) => a.localeCompare(b));

    return { banners, vendors, services, reviews, temples: temples.slice(0, 6), cities, categories };
}
