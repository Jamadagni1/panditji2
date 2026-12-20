import { NextResponse } from "next/server";
import { selectRows } from "@/lib/supabase";
import { FALLBACK_SERVICES, type ServiceItem, type ServiceType } from "@/lib/marketplace-data";

type ServiceRow = {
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
    rating: number | string | null;
    cancellation_policy: string | null;
};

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

const normalize = (value: string | null): string => {
    const trimmed = value?.trim().toLowerCase() ?? "";
    return trimmed && trimmed !== "all" ? trimmed : "";
};

const mapRow = (row: ServiceRow): ServiceItem => {
    const parsedRating = Number(row.rating);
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
        rating: Number.isFinite(parsedRating) && parsedRating > 0 ? parsedRating : 4.8,
        cancellationPolicy: row.cancellation_policy ?? "",
        bookingHref: bookingHrefFor(row.category, row.slug)
    };
};

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const category = normalize(searchParams.get("category"));
    const city = normalize(searchParams.get("city"));
    const lang = normalize(searchParams.get("lang"));
    const type = normalize(searchParams.get("type"));
    const q = normalize(searchParams.get("q"));

    let items: ServiceItem[] = FALLBACK_SERVICES;
    let source: "supabase" | "fallback" = "fallback";

    try {
        const rows = await selectRows<ServiceRow>(
            "service_catalog",
            "active=eq.true&order=sort_order.asc,created_at.asc&limit=500",
            60
        );
        if (rows.length > 0) {
            items = rows.map(mapRow);
            source = "supabase";
        }
    } catch (error) {
        console.error("services catalog fallback", error);
    }

    const services = items.filter((svc) => {
        if (category && svc.category.toLowerCase() !== category) return false;
        if (city && !svc.cities.some((c) => c.toLowerCase().includes(city))) return false;
        if (lang && !svc.languages.some((l) => l.toLowerCase() === lang || l.toLowerCase().includes(lang))) return false;
        if (type) {
            if (type === "online" && svc.serviceType !== "online" && svc.serviceType !== "both") return false;
            if (type === "offline" && svc.serviceType !== "offline" && svc.serviceType !== "both") return false;
            if (type === "both" && svc.serviceType !== "both") return false;
        }
        if (q) {
            const haystack = [
                svc.name,
                svc.desc,
                svc.tag,
                svc.category,
                svc.providerName,
                ...svc.cities,
                ...svc.languages
            ]
                .join(" ")
                .toLowerCase();
            if (!haystack.includes(q)) return false;
        }
        return true;
    });

    return NextResponse.json({ services, source });
}
