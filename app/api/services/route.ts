import { NextResponse } from "next/server";
import { selectRows } from "@/lib/supabase";
import { approvedRatingsBy } from "@/app/api/reviews/_lib/ratings";
import { CATALOG_SELECT, isVisibleRow, mapServiceRow, type ServiceRow } from "@/app/api/services/_lib/catalog";
import { fallbackListItems, type ServiceListItem } from "@/components/marketplace/types";

const normalize = (value: string | null): string => {
    const trimmed = value?.trim().toLowerCase() ?? "";
    return trimmed && trimmed !== "all" ? trimmed : "";
};

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const category = normalize(searchParams.get("category"));
    const city = normalize(searchParams.get("city"));
    const lang = normalize(searchParams.get("lang"));
    const type = normalize(searchParams.get("type"));
    const q = normalize(searchParams.get("q"));

    let items: ServiceListItem[] = fallbackListItems();
    let source: "supabase" | "fallback" = "fallback";

    try {
        // Only admin-approved, active services are listed.
        const rows = await selectRows<ServiceRow>(
            "service_catalog",
            `${CATALOG_SELECT}&active=eq.true&approval_status=eq.approved&order=sort_order.asc,created_at.asc&limit=500`,
            60
        );
        const visible = rows.filter(isVisibleRow);
        if (visible.length > 0) {
            const ratings = await approvedRatingsBy("service_id", 60);
            items = visible.map((row) => mapServiceRow(row, ratings));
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
