import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { pageMetadata } from "@/lib/i18n/metadata";
import { DEFAULT_LANG, isLang, withLang } from "@/lib/i18n/config";
import { claimPanditByEmail } from "@/lib/pandit-claim";
import { currentUser } from "@/lib/user-session";
import { selectRows } from "@/lib/supabase";
import "./pandit-portal.css";
import PanditAuthPage from "@/components/pandit-portal/PanditAuthPage";

export async function generateMetadata({
    params
}: {
    params: Promise<{ lang: string }>;
}): Promise<Metadata> {
    return pageMetadata(
        (await params).lang,
        "/pandit",
        "पंडित पोर्टल | Panditji Seva",
        "Register or login as a verified Pandit, publish home & online temple puja services, and manage live bookings."
    );
}

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
    const rawLang = (await params).lang;
    const lang = isLang(rawLang) ? rawLang : DEFAULT_LANG;
    const user = await currentUser();

    let migrationMissing = false;
    let hasProfile = false;

    if (user) {
        await claimPanditByEmail(user);
        try {
            const rows = await selectRows<{ id: string }>(
                "pandits",
                `select=id&user_id=eq.${encodeURIComponent(user.id)}&limit=1`
            );
            if (Array.isArray(rows) && rows.length > 0) {
                hasProfile = true;
            }
        } catch (error) {
            const msg = error instanceof Error ? error.message : String(error);
            if (/column|relation|does not exist|schema cache|42P01|42703/i.test(msg)) {
                migrationMissing = true;
            }
        }
        if (hasProfile) {
            redirect(withLang(lang, "/pandit/dashboard"));
        }
    }

    return <PanditAuthPage loggedInUser={user} migrationMissing={migrationMissing} />;
}
