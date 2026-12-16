import type { Metadata } from "next";
import { redirect } from "next/navigation";
import SubNavbar from "@/components/SubNavbar";
import { authCopy } from "@/lib/auth-copy";
import { isLang, withLang } from "@/lib/i18n/config";
import { currentUser } from "@/lib/user-session";
import { login, signup } from "./actions";
import "./login.css";

type Props = {
    params: Promise<{ lang: string }>;
    searchParams: Promise<{ next?: string; error?: string; notice?: string; tab?: string }>;
};

export const metadata: Metadata = { title: "Login | Panditji Seva", robots: { index: false } };

export default async function LoginPage({ params, searchParams }: Props) {
    const { lang } = await params;
    if (!isLang(lang)) return null;
    const { next = "/", error, notice, tab } = await searchParams;
    if (await currentUser()) redirect(withLang(lang, "/account"));

    const c = authCopy(lang);
    const hidden = (
        <>
            <input type="hidden" name="lang" value={lang} />
            <input type="hidden" name="next" value={next} />
        </>
    );

    return (
        <>
            <SubNavbar />
            <main className="auth-page">
                {error && <p className="auth-msg err">{c.errors[error] ?? c.errors.failed}</p>}
                {notice === "confirm" && <p className="auth-msg ok">{c.confirmEmail}</p>}
                <div className="auth-grid">
                    <form action={login} className="auth-card" id="login">
                        <h1>{c.loginTitle}</h1>
                        {hidden}
                        <input type="email" name="email" placeholder={c.email} autoComplete="email" maxLength={200} required />
                        <input type="password" name="password" placeholder={c.password} autoComplete="current-password" maxLength={200} required />
                        <button type="submit" className="book-btn">{c.login}</button>
                    </form>
                    <form action={signup} className={`auth-card${tab === "signup" ? " focus" : ""}`} id="signup">
                        <h2>{c.signupTitle}</h2>
                        {hidden}
                        <input name="name" placeholder={c.name} autoComplete="name" maxLength={100} required />
                        <input type="tel" name="phone" placeholder={c.phone} autoComplete="tel" pattern="\+?[0-9 ]{10,15}" maxLength={16} required />
                        <input type="email" name="email" placeholder={c.email} autoComplete="email" maxLength={200} required />
                        <input type="password" name="password" placeholder={c.password} autoComplete="new-password" minLength={8} maxLength={200} required />
                        <button type="submit" className="book-btn">{c.signup}</button>
                    </form>
                </div>
            </main>
        </>
    );
}
