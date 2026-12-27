import { NextResponse } from "next/server";
import { selectRows } from "@/lib/supabase";

type ListingRow = {
    id: string;
    pandit_id: string;
    kind: "pandit_puja" | "online_puja";
    title: string;
    category: string | null;
    descr: string;
    city: string;
    temple_slug: string;
    duration: string;
    price_paise: number;
    languages: string[];
    samagri_included: boolean;
    prasad_available: boolean;
    prasad_fee_paise: number;
    includes: string[];
    excludes: string[];
    cancellation_policy: string;
    approval_status: string;
    active: boolean;
    sort_order: number;
};

type PanditRow = {
    id: string;
    name: string;
    city: string | null;
    rating?: string | null;
    approval_status: string;
    active: boolean;
};

const normalize = (value: string | null) => {
    const trimmed = value?.trim().toLowerCase() ?? "";
    return trimmed && trimmed !== "all" ? trimmed : "";
};

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const rawKind = normalize(searchParams.get("kind"));
    const cityFilter = normalize(searchParams.get("city"));
    const templeFilter = normalize(searchParams.get("temple"));

    if (rawKind && rawKind !== "pandit_puja" && rawKind !== "online_puja") {
        return NextResponse.json({ listings: [], source: "empty" });
    }

    try {
        const query = new URLSearchParams({
            select: "*",
            approval_status: "eq.approved",
            active: "eq.true",
            order: "sort_order.asc,created_at.desc",
            limit: "300"
        });
        if (rawKind) query.set("kind", `eq.${rawKind}`);

        const rows = await selectRows<ListingRow>("pandit_listings", query.toString(), 60);
        if (!rows.length) {
            return NextResponse.json({ listings: [], source: "supabase" });
        }

        const panditIds = Array.from(new Set(rows.map((r) => r.pandit_id).filter(Boolean)));
        const panditRows = panditIds.length
            ? await selectRows<PanditRow>(
                  "pandits",
                  `select=id,name,city,rating,approval_status,active&id=in.(${panditIds.map(encodeURIComponent).join(",")})&approval_status=eq.approved&active=eq.true`,
                  60
              )
            : [];
        const panditById = new Map(panditRows.map((p) => [p.id, p]));

        const listings = rows
            .map((r) => {
                const pandit = panditById.get(r.pandit_id);
                if (!pandit) return null;
                return {
                    id: r.id,
                    panditId: pandit.id,
                    panditName: pandit.name,
                    panditCity: pandit.city ?? "",
                    panditRating: pandit.rating ?? "",
                    kind: r.kind,
                    title: r.title,
                    category: r.category ?? "",
                    descr: r.descr,
                    city: r.city || (pandit.city ?? ""),
                    templeSlug: r.temple_slug ?? "",
                    duration: r.duration ?? "",
                    pricePaise: r.price_paise ?? 0,
                    languages: Array.isArray(r.languages) ? r.languages : [],
                    samagriIncluded: Boolean(r.samagri_included),
                    prasadAvailable: Boolean(r.prasad_available),
                    prasadFeePaise: r.prasad_fee_paise ?? 0,
                    includes: Array.isArray(r.includes) ? r.includes : [],
                    excludes: Array.isArray(r.excludes) ? r.excludes : [],
                    cancellationPolicy: r.cancellation_policy ?? ""
                };
            })
            .filter((item): item is NonNullable<typeof item> => {
                if (!item) return false;
                if (cityFilter) {
                    const combinedCity = `${item.city} ${item.panditCity}`.toLowerCase();
                    if (!combinedCity.includes(cityFilter)) return false;
                }
                if (templeFilter && item.templeSlug.toLowerCase() !== templeFilter) return false;
                return true;
            });

        return NextResponse.json({ listings, source: "supabase" });
    } catch {
        // Gracefully handle missing table/columns or unconfigured Supabase.
        return NextResponse.json({ listings: [], source: "empty" });
    }
}
