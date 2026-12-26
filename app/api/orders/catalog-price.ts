import { selectRows } from "@/lib/supabase";
import { FALLBACK_EVENTS, FALLBACK_PILGRIMAGE, FALLBACK_SERVICES } from "@/lib/marketplace-data";
import { FALLBACK_ONLINE_PUJAS } from "@/lib/online-puja-data";
import { SAMAGRI_KITS } from "@/components/samagri/samagri-data";

/** Server-only. Authoritative prices (paise) for cart and booking item ids. Unknown ids resolve to undefined. */
export const MAX_ITEM_PRICE_PAISE = 50_000_000;

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const DB_PRICE_TABLES = ["service_catalog", "online_puja_packages", "pandit_listings", "events", "pilgrimage_packages"] as const;

/** Extra filter so a price is only used for rows that are on sale: vendor services wait for admin approval. */
const ON_SALE_FILTER: Record<string, string> = {
    service_catalog: "&active=eq.true&approval_status=eq.approved"
};

const FALLBACK_PRICES = new Map<string, number>([
    ...SAMAGRI_KITS.map((k) => [k.id, k.pricePaise] as [string, number]),
    ...FALLBACK_SERVICES.map((s) => [s.id, s.pricePaise] as [string, number]),
    ...FALLBACK_EVENTS.map((e) => [e.id, e.pricePaise] as [string, number]),
    ...FALLBACK_PILGRIMAGE.map((p) => [p.id, p.pricePaise] as [string, number]),
    ...FALLBACK_ONLINE_PUJAS.map((o) => [o.id, o.pricePaise] as [string, number])
]);

const validPrice = (price: unknown): price is number =>
    typeof price === "number" && Number.isInteger(price) && price >= 0 && price <= MAX_ITEM_PRICE_PAISE;

/** Price from one table row. Undefined when the id is not a UUID, the row is missing, or the table is not migrated. */
export async function dbPrice(table: string, id: string): Promise<number | undefined> {
    if (!UUID_RE.test(id)) return undefined;
    try {
        const rows = await selectRows<{ price_paise?: number }>(
            table,
            `select=price_paise&id=eq.${encodeURIComponent(id)}${ON_SALE_FILTER[table] ?? ""}&limit=1`
        );
        const price = rows[0]?.price_paise;
        return validPrice(price) ? price : undefined;
    } catch (error) {
        console.error(`price lookup failed for ${table}`, error);
        return undefined;
    }
}

export async function resolveCatalogPrice(id: string): Promise<number | undefined> {
    if (UUID_RE.test(id)) {
        for (const table of DB_PRICE_TABLES) {
            const price = await dbPrice(table, id);
            if (price !== undefined) return price;
        }
    }
    const fallback = FALLBACK_PRICES.get(id);
    return validPrice(fallback) ? fallback : undefined;
}
