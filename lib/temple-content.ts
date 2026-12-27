import { selectRows } from "@/lib/supabase";
import { FALLBACK_PANDITS, type PanditListItem } from "@/lib/pandit-booking-data";
import { FALLBACK_ONLINE_PUJAS, FALLBACK_TEMPLES, type OnlinePujaPackage, type TempleItem } from "@/lib/online-puja-data";

const LIVE = "active=eq.true&order=sort_order.asc,created_at.asc&limit=500";
const PANDIT_LIVE = "active=eq.true&approval_status=eq.approved&order=sort_order.asc,created_at.asc&limit=500";
const TTL = 60;

export type ContentSource = "supabase" | "fallback";

type Loaded<T> = { items: T[]; source: ContentSource };

/** Server-only helper matching lib/content.ts pattern: reads active rows or falls back cleanly. */
async function liveWithSource<Row, Item>(table: string, map: (row: Row) => Item, fallback: Item[], query = LIVE): Promise<Loaded<Item>> {
    try {
        const rows = await selectRows<Row>(table, query, TTL);
        return rows.length ? { items: rows.map(map), source: "supabase" } : { items: fallback, source: "fallback" };
    } catch (error) {
        console.error(`content ${table} fallback`, error);
        return { items: fallback, source: "fallback" };
    }
}

type TempleRow = {
    id: string;
    slug: string;
    name: string;
    city: string | null;
    state: string | null;
    deity: string | null;
    descr: string | null;
    photo_url: string | null;
    icon: string | null;
};

type OnlinePujaRow = {
    id: string;
    slug: string;
    temple_id: string | null;
    temple_slug: string | null;
    name: string;
    tag: string | null;
    descr: string | null;
    duration: string | null;
    price_paise: number | null;
    includes: string[] | null;
    excludes: string[] | null;
    prasad_available: boolean | null;
    prasad_fee_paise: number | null;
    cancellation_policy: string | null;
};

type PanditRow = {
    id: string;
    name: string;
    city: string | null;
    languages: string[] | null;
    specialties: string[] | null;
    experience_years: number | null;
    photo_url: string | null;
    avatar: string | null;
    rating: string | null;
    bio: string | null;
};

const toTextArray = (value: unknown): string[] =>
    Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0) : [];

export const getTemplesWithSource = () =>
    liveWithSource<TempleRow, TempleItem>(
        "temples",
        (r) => ({
            id: r.id,
            slug: r.slug,
            name: r.name,
            city: r.city ?? "",
            state: r.state ?? "",
            deity: r.deity ?? "",
            desc: r.descr ?? "",
            photoUrl: r.photo_url ?? null,
            icon: r.icon || "fas fa-gopuram"
        }),
        FALLBACK_TEMPLES
    );

export const getOnlinePujaPackagesWithSource = () =>
    liveWithSource<OnlinePujaRow, OnlinePujaPackage>(
        "online_puja_packages",
        (r) => ({
            id: r.id,
            slug: r.slug,
            templeId: r.temple_id ?? null,
            templeSlug: r.temple_slug ?? "",
            name: r.name,
            tag: r.tag ?? "",
            desc: r.descr ?? "",
            duration: r.duration ?? "",
            pricePaise: typeof r.price_paise === "number" && Number.isFinite(r.price_paise) ? r.price_paise : 0,
            includes: toTextArray(r.includes),
            excludes: toTextArray(r.excludes),
            prasadAvailable: r.prasad_available ?? true,
            prasadFeePaise: typeof r.prasad_fee_paise === "number" && Number.isFinite(r.prasad_fee_paise) ? r.prasad_fee_paise : 0,
            cancellationPolicy: r.cancellation_policy ?? ""
        }),
        FALLBACK_ONLINE_PUJAS
    );

export const getPanditListWithSource = () =>
    liveWithSource<PanditRow, PanditListItem>(
        "pandits",
        (r) => ({
            id: r.id,
            name: r.name,
            city: r.city ?? "",
            languages: toTextArray(r.languages),
            specialties: toTextArray(r.specialties),
            experienceYears: typeof r.experience_years === "number" && Number.isFinite(r.experience_years) ? r.experience_years : null,
            photoUrl: r.photo_url ?? null,
            avatar: r.avatar || "fas fa-om",
            rating: r.rating ?? "",
            bio: r.bio ?? ""
        }),
        FALLBACK_PANDITS,
        PANDIT_LIVE
    );

export const getTemples = async (): Promise<TempleItem[]> => (await getTemplesWithSource()).items;
export const getOnlinePujaPackages = async (): Promise<OnlinePujaPackage[]> => (await getOnlinePujaPackagesWithSource()).items;
export const getPanditList = async (): Promise<PanditListItem[]> => (await getPanditListWithSource()).items;
