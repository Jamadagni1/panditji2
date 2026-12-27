import type { Metadata } from "next";
import { pageMetadata } from "@/lib/i18n/metadata";
import "@/components/festivals/festivals.css";
import FestivalsPage, { type FestivalItem } from "@/components/festivals/FestivalsPage";
import SubNavbar from "@/components/SubNavbar";
import Link from "@/components/LocalLink";
import T from "@/components/T";
import Reveal from "@/components/Reveal";
import { selectRows } from "@/lib/supabase";

type FestivalRow = { id: string; name_en: string; name_hi: string; festival_date: string; puja_slug: string | null };

// Only verified festivals reach the page; the admin enters and verifies each date.
async function loadFestivals(): Promise<FestivalItem[]> {
    try {
        const rows = await selectRows<FestivalRow>(
            "festivals",
            "select=id,name_en,name_hi,festival_date,puja_slug&verified=eq.true&order=festival_date.asc&limit=500",
            300
        );
        return rows.map((row) => ({
            id: row.id,
            nameEn: row.name_en,
            nameHi: row.name_hi,
            date: row.festival_date,
            pujaSlug: row.puja_slug ?? ""
        }));
    } catch (error) {
        // Table not created yet or database unreachable: the page shows the empty state.
        console.error("festivals load failed", error);
        return [];
    }
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata((await params).lang, "/festivals", "त्योहार कैलेंडर व पूजा तिथियां | Panditji Seva");
}

export default async function Page() {
    const festivals = await loadFestivals();
    return (
        <>
            <SubNavbar>
                <li><Link className="nav-link" href="/panchang"><i className="fas fa-calendar-alt"></i> <T>पंचांग</T></Link></li>
                <li><Link className="nav-link" href="/horoscope"><i className="fas fa-star"></i> <T>राशिफल</T></Link></li>
                <li><Link className="nav-link" href="/"><i className="fas fa-arrow-left"></i> <T>होम वापस जाएं</T></Link></li>
            </SubNavbar>
            <Reveal />
            <section className="section festivals-section" style={{ paddingTop: 140, minHeight: "85vh" }}>
                <div className="container">
                    <FestivalsPage festivals={festivals} />
                </div>
            </section>
        </>
    );
}
