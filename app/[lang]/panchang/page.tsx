import type { Metadata } from "next";
import { pageMetadata } from "@/lib/i18n/metadata";
import T from "@/components/T";
import Link from "@/components/LocalLink";
import SubNavbar from "@/components/SubNavbar";
import Reveal from "@/components/Reveal";
import PanchangView from "@/components/panchang/PanchangView";
import { PanchangOverrides, sanitizeOverride } from "@/lib/panchang-data";
import { selectRows } from "@/lib/supabase";
import "./panchang.css";

type OverrideRow = { day: string; data: unknown };

/** Admin-verified panchang values by day. Empty when none are entered: calculated values are used. */
async function loadOverrides(): Promise<PanchangOverrides> {
    try {
        const rows = await selectRows<OverrideRow>("panchang_overrides", "select=day,data&order=day.asc&limit=2000", 300);
        const overrides: PanchangOverrides = {};
        for (const row of rows) {
            const values = sanitizeOverride(row.data);
            if (Object.keys(values).length > 0) overrides[row.day] = values;
        }
        return overrides;
    } catch (error) {
        // Table not created yet or database unreachable: calculated values are shown.
        console.error("panchang overrides load failed", error);
        return {};
    }
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata((await params).lang, "/panchang", "विस्तृत पंचांग एवं मुहूर्त | Panditji Seva");
}

export default async function PanchangPage() {
    const overrides = await loadOverrides();
    return (
        <>
            <SubNavbar>
                <li><Link className="nav-link" href="/tools"><i className="fas fa-tools"></i> <T>पूजा टूल्स</T></Link></li>
                <li><Link className="nav-link" href="/samagri"><i className="fas fa-shopping-basket"></i> <T>पूजा सामग्री</T></Link></li>
                <li><Link className="nav-link" href="/"><i className="fas fa-arrow-left"></i> <T>होम वापस जाएं</T></Link></li>
            </SubNavbar>
            <Reveal />
            <section className="section panchang-section" style={{ paddingTop: 140, minHeight: "85vh" }}>
                <div className="container">
                    <PanchangView overrides={overrides} />
                </div>
            </section>
        </>
    );
}
