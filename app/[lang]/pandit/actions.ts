"use server";

import { redirect } from "next/navigation";
import { AuthError, Session, signIn, signUp } from "@/lib/gotrue";
import { endSession, startSession } from "@/lib/user-session";
import { insertRow } from "@/lib/supabase";
import { DEFAULT_LANG, isLang, withLang } from "@/lib/i18n/config";

export type PanditAuthState = {
    error?: string | null;
    notice?: string | null;
    tab?: "login" | "signup";
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[0-9 ]{10,15}$/;

const field = (formData: FormData, name: string, max: number) =>
    String(formData.get(name) ?? "").trim().slice(0, max);

const parseList = (formData: FormData, name: string): string[] => {
    const raw = formData.getAll(name).map((v) => String(v));
    const items = raw
        .flatMap((v) => v.split(/[\n,]+/))
        .map((s) => s.trim())
        .filter(Boolean);
    return Array.from(new Set(items)).slice(0, 20);
};

function getLang(formData: FormData) {
    const lang = field(formData, "lang", 2);
    return isLang(lang) ? lang : DEFAULT_LANG;
}

export async function panditLogin(
    _prev: PanditAuthState,
    formData: FormData
): Promise<PanditAuthState> {
    const lang = getLang(formData);
    const email = field(formData, "email", 200).toLowerCase();
    const password = String(formData.get("password") ?? "").slice(0, 200);

    if (!EMAIL.test(email) || !password) {
        return { error: "Please enter a valid email address and password.", tab: "login" };
    }

    try {
        const session = await signIn(email, password);
        await startSession(session);
    } catch (error) {
        if (error instanceof AuthError) {
            return {
                error:
                    error.status === 400
                        ? "Invalid email or password. Please check your credentials."
                        : error.message || "Could not log in right now. Please try again.",
                tab: "login"
            };
        }
        return { error: "Authentication service is temporarily unavailable.", tab: "login" };
    }

    redirect(withLang(lang, "/pandit/dashboard"));
}

export async function panditSignup(
    _prev: PanditAuthState,
    formData: FormData
): Promise<PanditAuthState> {
    const lang = getLang(formData);
    const name = field(formData, "name", 100);
    const email = field(formData, "email", 200).toLowerCase();
    const password = String(formData.get("password") ?? "").slice(0, 200);
    const phone = field(formData, "phone", 16);
    const city = field(formData, "city", 100);
    const expRaw = field(formData, "experienceYears", 4);
    const experienceYears = expRaw ? Math.min(80, Math.max(0, Number.parseInt(expRaw, 10) || 0)) : 0;
    const languages = parseList(formData, "languages");
    const specialties = parseList(formData, "specialties");
    const bio = field(formData, "bio", 2000);

    if (!name || name.length < 2) {
        return { error: "Please enter your full name.", tab: "signup" };
    }
    if (!EMAIL.test(email)) {
        return { error: "Please enter a valid email address.", tab: "signup" };
    }
    if (password.length < 8) {
        return { error: "Password must be at least 8 characters long.", tab: "signup" };
    }
    if (!PHONE.test(phone)) {
        return { error: "Please enter a valid 10–15 digit phone number.", tab: "signup" };
    }
    if (!city) {
        return { error: "Please select or enter your city.", tab: "signup" };
    }

    let session: Session | null = null;
    try {
        session = await signUp(email, password, name, phone);
    } catch (error) {
        if (error instanceof AuthError) {
            const msg = /registered|exists/i.test(error.message)
                ? "An account with this email already exists. Please use the Pandit Login tab."
                : /password/i.test(error.message)
                    ? "Password is too weak. Use at least 8 characters."
                    : error.message || "Signup failed. Please try again.";
            return { error: msg, tab: "signup" };
        }
        return { error: "Authentication service is temporarily unavailable.", tab: "signup" };
    }

    if (!session) {
        return {
            notice: "Account created! Please check your email to confirm your address, then log in to complete your Pandit profile.",
            tab: "login"
        };
    }

    await startSession(session);

    try {
        await insertRow("pandits", {
            user_id: session.user.id,
            name,
            phone,
            email,
            city,
            languages,
            specialties,
            experience_years: experienceYears,
            bio,
            approval_status: "pending",
            active: false,
            available_slots: []
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const isSchemaMissing = /column|relation|does not exist|schema cache|42P01|42703/i.test(message);
        console.error("panditSignup profile insert failed:", message);
        if (isSchemaMissing) {
            return {
                notice: "Your login account was created, but the Pandit Portal database migration (20261220000200_pandit_portal.sql) has not been applied yet. Once applied, sign in again to complete your profile.",
                tab: "login"
            };
        }
        // Redirect to dashboard so the user can retry completing their profile via onboarding.
        redirect(withLang(lang, "/pandit/dashboard"));
    }

    redirect(withLang(lang, "/pandit/dashboard"));
}

export async function panditLogout(formData: FormData) {
    await endSession();
    redirect(withLang(getLang(formData), "/pandit"));
}
