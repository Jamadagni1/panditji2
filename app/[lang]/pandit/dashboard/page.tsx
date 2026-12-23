import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { pageMetadata } from "@/lib/i18n/metadata";
import { DEFAULT_LANG, isLang, withLang } from "@/lib/i18n/config";
import { claimPanditByEmail } from "@/lib/pandit-claim";
import { currentUser } from "@/lib/user-session";
import { selectRows } from "@/lib/supabase";
import "../pandit-portal.css";
import PanditDashboard, { type PanditProfile } from "@/components/pandit-portal/PanditDashboard";

export async function generateMetadata({
    params
}: {
    params: Promise<{ lang: string }>;
}): Promise<Metadata> {
    return pageMetadata(
        (await params).lang,
        "/pandit/dashboard",
        "पंडित डैशबोर्ड | Panditji Seva",
        "Manage your Pandit profile, services, live bookings, availability, and earnings."
    );
}

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
    const rawLang = (await params).lang;
    const lang = isLang(rawLang) ? rawLang : DEFAULT_LANG;
    const user = await currentUser();

    if (!user) {
        redirect(withLang(lang, "/pandit"));
    }

    await claimPanditByEmail(user);

    let pandit: PanditProfile | null = null;
    try {
        const rows = await selectRows<PanditProfile>(
            "pandits",
            `select=*&user_id=eq.${encodeURIComponent(user.id)}&limit=1`
        );
        pandit = rows[0] ?? null;
    } catch {
        pandit = null;
    }

    if (!pandit) {
        redirect(withLang(lang, "/pandit"));
    }

    return <PanditDashboard initialPandit={pandit} />;
}
