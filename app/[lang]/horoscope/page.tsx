import type { Metadata } from "next";
import { pageMetadata } from "@/lib/i18n/metadata";
import T from "@/components/T";
import Link from "@/components/LocalLink";
import SubNavbar from "@/components/SubNavbar";
import Reveal from "@/components/Reveal";
import HoroscopeView from "@/components/horoscope/HoroscopeView";
import { DailyTexts, ZODIAC_ORDER, ZodiacKey } from "@/lib/horoscope-data";
import { DEFAULT_LANG, isLang } from "@/lib/i18n/config";
import { selectRows } from "@/lib/supabase";
import "./horoscope.css";

type DailyRow = { sign: string; summary: string };

// India-time date, so the reading switches over at local midnight.
const indiaToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

/** Reviewed texts for today in this language. Empty when none are entered: the page then shows no reading. */
async function loadDailyTexts(lang: string): Promise<DailyTexts> {
    try {
        const rows = await selectRows<DailyRow>(
            "daily_horoscopes",
            `select=sign,summary&day=eq.${indiaToday()}&lang=eq.${encodeURIComponent(lang)}&reviewed=eq.true&limit=12`,
            300
        );
        const texts: DailyTexts = {};
        for (const row of rows) {
            if (ZODIAC_ORDER.includes(row.sign as ZodiacKey)) texts[row.sign as ZodiacKey] = row.summary;
        }
        return texts;
    } catch (error) {
        // Table not created yet or database unreachable: the page falls back to "coming soon" for today.
        console.error("daily horoscope load failed", error);
        return {};
    }
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata((await params).lang, "/horoscope", "आज का राशिफल एवं 2027 वार्षिक राशिफल | Panditji Seva");
}

export default async function HoroscopePage({ params }: { params: Promise<{ lang: string }> }) {
    const { lang } = await params;
    const dailyTexts = await loadDailyTexts(isLang(lang) ? lang : DEFAULT_LANG);
    return (
        <>
            <SubNavbar>
                <li><Link className="nav-link" href="/panchang"><i className="fas fa-calendar-alt"></i> <T>पंचांग</T></Link></li>
                <li><Link className="nav-link" href="/tools"><i className="fas fa-tools"></i> <T>पूजा टूल्स</T></Link></li>
                <li><Link className="nav-link" href="/"><i className="fas fa-arrow-left"></i> <T>होम वापस जाएं</T></Link></li>
            </SubNavbar>
            <Reveal />
            <section className="section horoscope-section" style={{ paddingTop: 145, minHeight: "100vh" }}>
                <div className="container">
                    <HoroscopeView dailyTexts={dailyTexts} />
                </div>
            </section>
        </>
    );
}
