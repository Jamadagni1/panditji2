import { selectRows } from "@/lib/supabase";
import { type ServiceType } from "@/lib/marketplace-data";
import { serviceReviews, type RatingSummary, type ReviewItem } from "@/app/api/reviews/_lib/ratings";
import { fallbackListItems, type ServiceListItem } from "@/components/marketplace/types";

export type ServiceRow = {
    id: string;
    slug: string;
    category: string;
    name: string;
    tag: string | null;
    descr: string | null;
    duration: string | null;
    price_paise: number | null;
    cities: string[] | null;
    languages: string[] | null;
    service_type: string | null;
    includes: string[] | null;
    excludes: string[] | null;
    samagri_provider: string | null;
    provider_name: string | null;
    cancellation_policy: string | null;
    photo_url: string | null;
    time_slots: string[] | null;
    vendor_id: string | null;
    vendor: { status: string } | null;
};

/** Embedded vendor status lets public listings hide services whose vendor is not approved. */
export const CATALOG_SELECT = "select=*,vendor:vendors(status)";

const toTextArray = (value: unknown): string[] =>
    Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0) : [];

const toServiceType = (value: unknown): ServiceType =>
    value === "online" || value === "offline" || value === "both" ? value : "both";

const bookingHrefFor = (category: string, slug: string): string => {
    switch (category) {
        case "pandit":
            return "/pandit-booking";
        case "online_puja":
        case "temple_puja":
            return "/online-puja";
        case "astrology":
        case "kundli":
            return "/kundli-matching";
        case "samagri":
            return "/samagri";
        case "events":
            return "/events";
        case "pilgrimage":
            return "/pilgrimage";
        default:
            return `/services/${slug}`;
    }
};

/** Vendor services are visible only when the vendor is approved (admin approval of the service is checked in the query). */
export const isVisibleRow = (row: ServiceRow): boolean => !row.vendor_id || row.vendor?.status === "approved";

export function mapServiceRow(row: ServiceRow, ratings: Map<string, RatingSummary>): ServiceListItem {
    const summary = ratings.get(row.id);
    return {
        id: row.id,
        slug: row.slug,
        category: row.category,
        name: row.name,
        tag: row.tag ?? "",
        desc: row.descr ?? "",
        duration: row.duration ?? "",
        pricePaise: typeof row.price_paise === "number" && row.price_paise >= 0 ? row.price_paise : 0,
        cities: toTextArray(row.cities),
        languages: toTextArray(row.languages),
        serviceType: toServiceType(row.service_type),
        includes: toTextArray(row.includes),
        excludes: toTextArray(row.excludes),
        samagriProvider: row.samagri_provider ?? "",
        providerName: row.provider_name ?? "",
        rating: summary?.rating ?? 0,
        reviewCount: summary?.count ?? 0,
        cancellationPolicy: row.cancellation_policy ?? "",
        // Vendor services open their own detail page; catalogue services keep their category booking flow.
        bookingHref: row.vendor_id ? `/services/${row.slug}` : bookingHrefFor(row.category, row.slug),
        photoUrl: row.photo_url ?? "",
        timeSlots: toTextArray(row.time_slots),
        vendorId: row.vendor_id
    };
}

/** One visible service by slug, with its approved reviews. Null when neither the database nor the fallback has it. */
export async function loadServiceBySlug(slug: string): Promise<{ svc: ServiceListItem; reviews: ReviewItem[] } | null> {
    try {
        const rows = await selectRows<ServiceRow>(
            "service_catalog",
            `${CATALOG_SELECT}&slug=eq.${encodeURIComponent(slug)}&active=eq.true&approval_status=eq.approved&limit=1`
        );
        const row = rows[0];
        if (row && isVisibleRow(row)) {
            const all = await serviceReviews(row.id, 500);
            const count = all.length;
            const rating = count > 0 ? Math.round((all.reduce((s, r) => s + Number(r.rating), 0) / count) * 10) / 10 : 0;
            return {
                svc: mapServiceRow(row, new Map([[row.id, { rating, count }]])),
                reviews: all.slice(0, 20)
            };
        }
    } catch (error) {
        console.error("service lookup failed", error);
    }
    const fallback = fallbackListItems().find((item) => item.slug === slug);
    return fallback ? { svc: fallback, reviews: [] } : null;
}

