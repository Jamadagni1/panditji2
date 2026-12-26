import { selectRows } from "@/lib/supabase";

export type VendorPerformance = {
    id: string;
    name: string;
    status: string;
    active: boolean;
    featured: boolean;
    services: number;
    open: number;
    done: number;
    cancelled: number;
    reviews: number;
    avgRating: number | null;
};

/** Per-vendor counts from bookings (assigned vendor, else the service owner) and approved reviews. Read-only. */
export async function loadVendorPerformance(): Promise<VendorPerformance[]> {
    const [vendors, services, bookings, reviews] = await Promise.all([
        selectRows<{ id: string; name: string; status: string; active: boolean; featured: boolean }>(
            "vendors",
            "select=id,name,status,active,featured&order=name.asc&limit=1000"
        ),
        selectRows<{ id: string; vendor_id: string }>("service_catalog", "select=id,vendor_id&vendor_id=not.is.null&limit=5000"),
        selectRows<{ id: string; service_id: string | null; vendor_id: string | null; status: string }>("bookings", "select=id,service_id,vendor_id,status&or=(vendor_id.not.is.null,service_id.not.is.null)&limit=5000"),
        selectRows<{ booking_id: string; rating: number }>("reviews", "select=booking_id,rating&booking_id=not.is.null&approved=eq.true&limit=5000")
    ]);

    const serviceVendor = new Map(services.map((s) => [s.id, s.vendor_id]));
    const bookingVendor = new Map<string, string>();
    const perf = new Map<string, VendorPerformance & { ratingSum: number }>();
    for (const v of vendors) {
        perf.set(v.id, {
            id: v.id,
            name: v.name,
            status: v.status,
            active: v.active,
            featured: v.featured,
            services: 0,
            open: 0,
            done: 0,
            cancelled: 0,
            reviews: 0,
            avgRating: null,
            ratingSum: 0
        });
    }
    for (const s of services) {
        const row = perf.get(s.vendor_id);
        if (row) row.services += 1;
    }
    for (const b of bookings) {
        const vendorId = b.vendor_id ?? (b.service_id ? serviceVendor.get(b.service_id) : undefined);
        const row = vendorId ? perf.get(vendorId) : undefined;
        if (!row) continue;
        bookingVendor.set(b.id, row.id);
        if (b.status === "done") row.done += 1;
        else if (b.status === "cancelled") row.cancelled += 1;
        else row.open += 1;
    }
    for (const r of reviews) {
        const vendorId = bookingVendor.get(r.booking_id);
        const row = vendorId ? perf.get(vendorId) : undefined;
        if (!row) continue;
        row.reviews += 1;
        row.ratingSum += Number(r.rating) || 0;
    }
    return [...perf.values()].map(({ ratingSum, ...row }) => ({
        ...row,
        avgRating: row.reviews ? Math.round((ratingSum / row.reviews) * 10) / 10 : null
    }));
}
