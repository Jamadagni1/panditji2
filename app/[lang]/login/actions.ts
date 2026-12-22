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

/** `error` is a key of authCopy().errors. */
export type AuthState = { error?: string; notice?: "confirm" };

/** Turns a Supabase failure into a message key. The real reason goes to the server log. */
function errorKey(action: "login" | "signup", error: unknown): string {
    if (!(error instanceof AuthError)) {
        console.error(`${action} unavailable`, error);
        return "unavailable";
    }
    const { status, message } = error;
    if (/not confirmed/i.test(message)) return "unconfirmed";
    if (action === "login" && status === 400) return "invalid";
    if (/registered|exists/i.test(message)) return "exists";
    if (/password/i.test(message)) return "weak";

    console.error(`${action} failed`, status, message);
    // The confirmation email could not go out: hourly limit, address not allowed, or a mail server error.
    if (/email rate|not authorized|sending/i.test(message)) return "mail";
    if (status === 429) return "busy";
    if (/email.*invalid/i.test(message)) return "email";
    return "failed";
}

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
    const { lang, next } = context(formData);
    const email = field(formData, "email", 200).toLowerCase();
    const password = String(formData.get("password") ?? "").slice(0, 200);
    if (!EMAIL.test(email) || !password) return { error: "input" };

    try {
        await startSession(await signIn(email, password));
    } catch (error) {
        return { error: errorKey("login", error) };
    }
    redirect(withLang(lang, next));
}

export async function signup(_prev: AuthState, formData: FormData): Promise<AuthState> {
    const { lang, next } = context(formData);
    const name = field(formData, "name", 100);
    const phone = field(formData, "phone", 16);
    const email = field(formData, "email", 200).toLowerCase();
    const password = String(formData.get("password") ?? "").slice(0, 200);

    if (!name || !EMAIL.test(email) || !PHONE.test(phone)) return { error: "input" };
    if (password.length < 8) return { error: "weak" };

    let session: Session | null = null;
    try {
        session = await signUp(email, password, name, phone);
    } catch (error) {
        return { error: errorKey("signup", error) };
    }
    if (!session) return { notice: "confirm" };
    await startSession(session);
    redirect(withLang(lang, next));
}

export async function logout(formData: FormData) {
    await endSession();
    redirect(withLang(context(formData).lang, "/"));
}
