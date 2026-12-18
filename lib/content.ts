import { selectRows } from "@/lib/supabase";
import { ASTROLOGERS, type Astrologer } from "@/lib/astrology-data";
import { SHASTRA_BOOKS, type ShastraBook } from "@/lib/books-data";

const LIVE = "active=eq.true&order=sort_order.asc,created_at.asc&limit=500";

/** Rows the admin edited, else the built-in list (table empty, missing or unreachable). */
async function live<Row, Item>(table: string, map: (row: Row) => Item, fallback: Item[]): Promise<Item[]> {
    try {
        const rows = await selectRows<Row>(table, LIVE);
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
