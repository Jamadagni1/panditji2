import { selectRows } from "@/lib/supabase";

export type RatingSummary = { rating: number; count: number };

type LinkedReviewRow = {
    rating: number | string;
    booking: { service_id: string | null; vendor_id: string | null } | null;
};

export type ReviewItem = {
    id: string;
    created_at: string;
    name: string;
    city: string | null;
    rating: number;
    body: string;
    lang: string;
};

/**
 * Average of approved customer reviews grouped by a booking column ("service_id" or "vendor_id").
 * Only real approved reviews count; an item with no reviews has no entry in the map.
 */
export async function approvedRatingsBy(
    column: "service_id" | "vendor_id",
    revalidate?: number
): Promise<Map<string, RatingSummary>> {
    const rows = await selectRows<LinkedReviewRow>(
        "reviews",
        "select=rating,booking:bookings(service_id,vendor_id)&approved=eq.true&booking_id=not.is.null&limit=5000",
        revalidate
    );
    const totals = new Map<string, { sum: number; count: number }>();
    for (const row of rows) {
        const key = row.booking?.[column];
        const value = Number(row.rating);
        if (!key || !Number.isFinite(value)) continue;
        const total = totals.get(key) ?? { sum: 0, count: 0 };
        total.sum += value;
        total.count += 1;
        totals.set(key, total);
    }
    const summary = new Map<string, RatingSummary>();
    for (const [key, total] of totals) {
        summary.set(key, { rating: Math.round((total.sum / total.count) * 10) / 10, count: total.count });
    }
    return summary;
}

/** Approved reviews for bookings of one service, newest first. `serviceId` must already be a validated UUID. */
export async function serviceReviews(serviceId: string, limit: number): Promise<ReviewItem[]> {
    const rows = await selectRows<ReviewItem & { booking: unknown }>(
        "reviews",
        `select=id,created_at,name,city,rating,body,lang,booking:bookings!inner(service_id)&approved=eq.true&booking.service_id=eq.${serviceId}&order=created_at.desc&limit=${limit}`,
        60
    );
    return rows.map((r) => ({
        id: r.id,
        created_at: r.created_at,
        name: r.name,
        city: r.city,
        rating: r.rating,
        body: r.body,
        lang: r.lang
    }));
}
