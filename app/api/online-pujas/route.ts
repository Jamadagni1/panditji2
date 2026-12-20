import { NextResponse } from "next/server";
import { getOnlinePujaPackagesWithSource, getTemplesWithSource } from "@/lib/temple-content";

const normalize = (value: string | null) => {
    const trimmed = value?.trim().toLowerCase() ?? "";
    return trimmed && trimmed !== "all" ? trimmed : "";
};

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const templeFilter = normalize(searchParams.get("temple"));
    const cityFilter = normalize(searchParams.get("city"));

    const [templesRes, packagesRes] = await Promise.all([
        getTemplesWithSource(),
        getOnlinePujaPackagesWithSource()
    ]);

    const temples = cityFilter
        ? templesRes.items.filter((t) => t.city.toLowerCase().includes(cityFilter))
        : templesRes.items;

    const matchingTempleSlugs = new Set(temples.map((t) => t.slug.toLowerCase()));
    const matchingTempleIds = new Set(temples.map((t) => t.id.toLowerCase()));

    const packages = packagesRes.items.filter((pkg) => {
        const pkgTempleSlug = pkg.templeSlug.toLowerCase();
        const pkgTempleId = pkg.templeId?.toLowerCase() ?? "";

        if (cityFilter) {
            const inMatchingTemple =
                (pkgTempleSlug && matchingTempleSlugs.has(pkgTempleSlug)) ||
                (pkgTempleId && matchingTempleIds.has(pkgTempleId));
            if (!inMatchingTemple) return false;
        }

        if (templeFilter) {
            if (pkgTempleSlug !== templeFilter && pkgTempleId !== templeFilter) return false;
        }

        return true;
    });

    const source = templesRes.source === "supabase" || packagesRes.source === "supabase" ? "supabase" : "fallback";

    return NextResponse.json({ temples, packages, source });
}
