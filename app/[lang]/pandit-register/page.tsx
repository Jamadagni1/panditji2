import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { pageMetadata } from "@/lib/i18n/metadata";
import { DEFAULT_LANG, isLang, withLang } from "@/lib/i18n/config";
import { currentUser } from "@/lib/user-session";
import { selectRows } from "@/lib/supabase";
import "../pandit/pandit-portal.css";
import PanditRegisterForm from "@/components/pandit-portal/PanditRegisterForm";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata(
        (await params).lang,
        "/pandit-register",
        "पंडित पंजीकरण | Panditji Seva",
        "Register as a Pandit on Panditji Seva. Add your details, services, availability and dakshina in one form. Our team reviews every profile before it goes live."
    );
}

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
    const rawLang = (await params).lang;
    const lang = isLang(rawLang) ? rawLang : DEFAULT_LANG;
    const user = await currentUser();

    if (user) {
        const rows = await selectRows<{ id: string }>(
            "pandits",
            `select=id&user_id=eq.${encodeURIComponent(user.id)}&limit=1`
        );
        if (rows.length > 0) redirect(withLang(lang, "/pandit/dashboard"));
    }

    return (
        <PanditRegisterForm
            loggedInUser={user ? { name: user.name, email: user.email, phone: user.phone } : null}
        />
    );
}
