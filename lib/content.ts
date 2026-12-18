import { selectRows } from "@/lib/supabase";
import { ASTROLOGERS, type Astrologer } from "@/lib/astrology-data";
import { SHASTRA_BOOKS, type ShastraBook } from "@/lib/books-data";
import { DEFAULT_CONFIG, DEFAULT_HOME, type HomeContent, type SiteConfig } from "@/lib/site-config-defaults";

const LIVE = "active=eq.true&order=sort_order.asc,created_at.asc&limit=500";
const TTL = 60;

/** Rows the admin edited, else the built-in list (table empty, missing or unreachable). */
async function live<Row, Item>(table: string, map: (row: Row) => Item, fallback: Item[]): Promise<Item[]> {
    try {
        const rows = await selectRows<Row>(table, LIVE, TTL);
        return rows.length ? rows.map(map) : fallback;
    } catch (error) {
        console.error(`content ${table} fallback`, error);
        return fallback;
    }
}

export const getAstrologers = () =>
    live<Astrologer & { slug: string }, Astrologer>("astrologers", (r) => ({ id: r.slug, cat: r.cat, avatar: r.avatar, name: r.name, role: r.role, exp: r.exp, fee: r.fee }), ASTROLOGERS);

export const getBooks = () =>
    live<{ slug: string; cat: ShastraBook["cat"]; cat_label: string; icon: string; title: string; descr: string; structure: string; sample: string }, ShastraBook>(
        "shastra_books",
        (r) => ({ id: r.slug, cat: r.cat, catLabel: r.cat_label, icon: r.icon, title: r.title, desc: r.descr, structure: r.structure, sample: r.sample }),
        SHASTRA_BOOKS
    );

async function setting<T>(key: string): Promise<T | undefined> {
    try {
        const rows = await selectRows<{ value: T }>("site_settings", `select=value&key=eq.${key}`, TTL);
        return rows[0]?.value;
    } catch (error) {
        console.error(`setting ${key} fallback`, error);
        return undefined;
    }
}

export async function getSiteConfig(): Promise<SiteConfig> {
    const saved = (await setting<Partial<SiteConfig>>("site_config")) ?? {};
    const config = { ...DEFAULT_CONFIG };
    for (const key of Object.keys(DEFAULT_CONFIG) as (keyof SiteConfig)[]) {
        if (typeof saved[key] === "string" && saved[key]!.trim()) config[key] = saved[key]!.trim();
    }
    return config;
}

/** Texts the admin changed for one language, keyed like the dictionary. */
export async function getTextOverrides(lang: string): Promise<Record<string, string>> {
    const all = await setting<Record<string, Record<string, string>>>("text_overrides");
    return all?.[lang] ?? {};
}

export async function getHomeContent(): Promise<HomeContent> {
    const [pujas, sanskaars, pandits] = await Promise.all([
        live<{ tag: string; name: string; descr: string }, HomeContent["pujas"][number]>("home_puja_cards", (r) => ({ tag: r.tag, name: r.name, desc: r.descr }), DEFAULT_HOME.pujas),
        live<{ name: string; descr: string }, HomeContent["sanskaars"][number]>("home_sanskaars", (r) => ({ name: r.name, desc: r.descr }), DEFAULT_HOME.sanskaars),
        live<{ avatar: string; name: string; rating: string; bio: string | null }, HomeContent["pandits"][number]>("pandits", (r) => ({ avatar: r.avatar, name: r.name, rating: r.rating, desc: r.bio ?? "" }), DEFAULT_HOME.pandits)
    ]);
    const builtIn = sanskaars === DEFAULT_HOME.sanskaars;
    return { pujas, sanskaars, pandits, sanskaarOptions: builtIn ? DEFAULT_HOME.sanskaarOptions : sanskaars.map((s): [string, string] => [s.name, s.name]) };
}
