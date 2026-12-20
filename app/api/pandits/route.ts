import { NextResponse } from "next/server";
import { getPanditListWithSource } from "@/lib/temple-content";

const normalize = (value: string | null) => {
    const trimmed = value?.trim().toLowerCase() ?? "";
    return trimmed && trimmed !== "all" ? trimmed : "";
};

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const cityFilter = normalize(searchParams.get("city"));
    const langFilter = normalize(searchParams.get("lang"));

    const { items, source } = await getPanditListWithSource();

    const pandits = items.filter((pandit) => {
        if (cityFilter && !pandit.city.toLowerCase().includes(cityFilter)) return false;
        if (langFilter && !pandit.languages.some((l) => l.toLowerCase() === langFilter || l.toLowerCase().includes(langFilter))) {
            return false;
        }
        return true;
    });

    return NextResponse.json({ pandits, source });
}
