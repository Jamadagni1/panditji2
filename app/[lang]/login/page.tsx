import type { Metadata } from "next";
import { redirect } from "next/navigation";
import SubNavbar from "@/components/SubNavbar";
import AuthPanel from "@/components/auth/AuthPanel";
import { isLang, withLang } from "@/lib/i18n/config";
import { currentUser } from "@/lib/user-session";
import "./login.css";

type Props = {
    params: Promise<{ lang: string }>;
    searchParams: Promise<{ next?: string; tab?: string }>;
};

export const metadata: Metadata = { title: "Login | Panditji Seva", robots: { index: false } };

export default async function LoginPage({ params, searchParams }: Props) {
    const { lang } = await params;
    if (!isLang(lang)) return null;
    const { next = "/", tab } = await searchParams;
    if (await currentUser()) redirect(withLang(lang, "/account"));
    const initialTab = tab === "signup" ? "signup" : "login";

    return (
        <>
            <SubNavbar />
            <main className="auth-page">
                <AuthPanel key={initialTab} next={next} initialTab={initialTab} />
            </main>
        </>
    );
}
