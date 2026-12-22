"use server";

import { redirect } from "next/navigation";
import { AuthError, Session, signIn, signUp } from "@/lib/gotrue";
import { endSession, startSession } from "@/lib/user-session";
import { DEFAULT_LANG, isLang, withLang } from "@/lib/i18n/config";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[0-9 ]{10,15}$/;

const field = (formData: FormData, name: string, max: number) => String(formData.get(name) ?? "").trim().slice(0, max);

/** Only same-site paths without a language prefix: "/", "/account", "/#booking". */
const safeNext = (next: string) => (/^\/(?!\/)[\w#/-]*$/.test(next) ? next : "/");

function context(formData: FormData) {
    const lang = field(formData, "lang", 2);
    return { lang: isLang(lang) ? lang : DEFAULT_LANG, next: safeNext(field(formData, "next", 100)) };
}

const back = (lang: string, next: string, query: Record<string, string>) =>
    `${withLang(isLang(lang) ? lang : DEFAULT_LANG, "/login")}?${new URLSearchParams({ next, ...query })}`;

export async function login(formData: FormData) {
    const { lang, next } = context(formData);
    const email = field(formData, "email", 200).toLowerCase();
    const password = String(formData.get("password") ?? "").slice(0, 200);
    if (!EMAIL.test(email) || !password) redirect(back(lang, next, { error: "input" }));

    try {
        await startSession(await signIn(email, password));
    } catch (error) {
        if (!(error instanceof AuthError)) throw error;
        redirect(back(lang, next, { error: error.status === 400 ? "invalid" : "failed" }));
    }
    redirect(withLang(lang, next));
}

export async function signup(formData: FormData) {
    const { lang, next } = context(formData);
    const name = field(formData, "name", 100);
    const phone = field(formData, "phone", 16);
    const email = field(formData, "email", 200).toLowerCase();
    const password = String(formData.get("password") ?? "").slice(0, 200);
    const fail = (error: string) => redirect(back(lang, next, { error, tab: "signup" }));

    if (!name || !EMAIL.test(email) || !PHONE.test(phone)) fail("input");
    if (password.length < 8) fail("weak");

    let session: Session | null = null;
    try {
        session = await signUp(email, password, name, phone);
    } catch (error) {
        if (!(error instanceof AuthError)) throw error;
        console.error("signup failed", error.status, error.message);
        // Supabase could not send the confirmation email: rate limit, address not allowed, or a mail server error.
        if (error.status === 429 || /not authorized|sending/i.test(error.message)) fail("mail");
        fail(/registered|exists/i.test(error.message) ? "exists" : /password/i.test(error.message) ? "weak" : "failed");
    }
    if (!session) redirect(back(lang, next, { notice: "confirm" }));
    await startSession(session);
    redirect(withLang(lang, next));
}

export async function logout(formData: FormData) {
    await endSession();
    redirect(withLang(context(formData).lang, "/"));
}
