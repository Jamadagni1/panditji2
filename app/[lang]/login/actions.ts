"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuthError, Session, SignUpResult, sendPhoneOtp, signIn, signUpAccount, verifyPhoneOtp } from "@/lib/gotrue";
import { selectRows, upsertRow } from "@/lib/supabase";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { endSession, isBlocked, recordLoginEvent, revokeSession, startSession } from "@/lib/user-session";
import { DEFAULT_LANG, LANG_COOKIE, isLang, withLang } from "@/lib/i18n/config";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PINCODE = /^[1-9][0-9]{5}$/;
const OTP = /^[0-9]{6}$/;
const MINUTE = 60_000;

const field = (formData: FormData, name: string, max: number) => String(formData.get(name) ?? "").trim().slice(0, max);

/** Same-site paths without a language prefix, query string allowed: "/", "/account", "/pandit-booking?service=x". Rejects "//", "/\\" and whitespace. */
const safeNext = (next: string) => (/^\/(?![/\\])[^\s\\]*$/.test(next) ? next : "/");

/** E.164. A bare 10-digit number is an Indian mobile (+91); a leading + is taken as an international number. */
function toE164(raw: string): string | null {
    const trimmed = raw.trim();
    const digits = trimmed.replace(/\D/g, "");
    if (trimmed.startsWith("+")) return /^[1-9]\d{7,14}$/.test(digits) ? `+${digits}` : null;
    if (digits.length === 10 && /^[6-9]/.test(digits)) return `+91${digits}`;
    if (digits.length === 12 && digits.startsWith("91") && /^[6-9]/.test(digits.slice(2))) return `+${digits}`;
    return null;
}

/** True when any [key, limit, windowMs] bucket is full. Every bucket is counted. */
function limited(buckets: [string, number, number][]): boolean {
    return buckets.map(([key, limit, windowMs]) => !rateLimit(key, limit, windowMs)).some(Boolean);
}

function context(formData: FormData) {
    const lang = field(formData, "lang", 2);
    return { lang: isLang(lang) ? lang : DEFAULT_LANG, next: safeNext(field(formData, "next", 300)) };
}

const consentGiven = (formData: FormData) => formData.get("consent") === "yes";

/** `error` is a key of authCopy().errors. `phone`/`name`/`city`/`pincode` are echoed back to the OTP code step. */
export type AuthState = { error?: string; notice?: "confirm" | "otp"; phone?: string; name?: string; city?: string; pincode?: string };

/** Turns a Supabase failure into a message key. The real reason goes to the server log. */
function errorKey(action: "login" | "signup" | "otp", error: unknown): string {
    if (!(error instanceof AuthError)) {
        console.error(`${action} unavailable`, error);
        return "unavailable";
    }
    const { status, message } = error;
    if (status === 429) return "busy";
    if (/not confirmed/i.test(message)) return "unconfirmed";
    if (/password/i.test(message)) return "weak";
    if (status === 400 && action !== "signup") return "invalid";

    console.error(`${action} failed`, status, message);
    // The confirmation email could not go out: hourly limit, address not allowed, or a mail server error.
    if (/email rate|not authorized|sending/i.test(message)) return "mail";
    if (/email.*invalid/i.test(message)) return "email";
    return "failed";
}

/** Writes profile fields after the auth user exists. Logged, not thrown: the account is already created and the customer is signed in. */
async function saveProfile(userId: string, row: Record<string, unknown>) {
    try {
        await upsertRow("profiles", { id: userId, ...row }, "id");
    } catch (error) {
        console.error("profile not saved", error);
    }
}

/** On a browser without a language cookie, the customer's saved profiles.preferred_lang fills it in. Read failures are logged and skipped. */
async function restoreLang(userId: string) {
    const jar = await cookies();
    if (jar.get(LANG_COOKIE)) return;
    try {
        const rows = await selectRows<{ preferred_lang: string | null }>("profiles", `id=eq.${encodeURIComponent(userId)}&select=preferred_lang&limit=1`);
        const saved = rows[0]?.preferred_lang;
        if (isLang(saved)) jar.set(LANG_COOKIE, saved, { path: "/", maxAge: 31536000, sameSite: "lax" });
    } catch (error) {
        console.error("preferred language not read", error);
    }
}

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
    const { lang, next } = context(formData);
    const email = field(formData, "email", 200).toLowerCase();
    const password = String(formData.get("password") ?? "").slice(0, 200);
    if (!EMAIL.test(email) || !password) return { error: "input" };

    const ip = clientIp(await headers());
    if (limited([[`login:email:${email}`, 5, 15 * MINUTE], [`login:ip:${ip}`, 30, 15 * MINUTE]])) return { error: "busy" };

    let session: Session;
    try {
        session = await signIn(email, password);
    } catch (error) {
        await recordLoginEvent(email, false, ip);
        return { error: errorKey("login", error) };
    }
    if (await isBlocked(session.user.id)) {
        await revokeSession(session);
        await recordLoginEvent(email, false, ip);
        return { error: "blocked" };
    }
    await recordLoginEvent(email, true, ip);
    await startSession(session);
    await restoreLang(session.user.id);
    redirect(withLang(lang, next));
}

export async function signup(_prev: AuthState, formData: FormData): Promise<AuthState> {
    const { lang, next } = context(formData);
    const name = field(formData, "name", 100);
    const city = field(formData, "city", 100);
    const pincode = field(formData, "pincode", 6);
    const phone = toE164(field(formData, "phone", 16));
    const email = field(formData, "email", 200).toLowerCase();
    const password = String(formData.get("password") ?? "").slice(0, 200);

    if (!name || !city || !PINCODE.test(pincode) || !EMAIL.test(email) || !phone) return { error: "input" };
    if (!consentGiven(formData)) return { error: "consent" };
    if (password.length < 8) return { error: "weak" };

    const ip = clientIp(await headers());
    if (limited([[`signup:ip:${ip}`, 10, 60 * MINUTE]])) return { error: "busy" };

    let result: SignUpResult;
    try {
        result = await signUpAccount(email, password, name, phone, new Date().toISOString());
    } catch (error) {
        // An existing address gets the same answer as a new one, so sign-up cannot be used to find accounts.
        if (error instanceof AuthError && /registered|exists/i.test(error.message)) return { notice: "confirm" };
        return { error: errorKey("signup", error) };
    }
    await saveProfile(result.userId, { full_name: name, phone, city, pincode });
    if (!result.session) return { notice: "confirm" };
    await startSession(result.session);
    redirect(withLang(lang, next));
}

/** Sends an SMS code. Login mode never creates an account; an unknown number gets the same answer as a known one. */
export async function requestOtp(_prev: AuthState, formData: FormData): Promise<AuthState> {
    const mode = field(formData, "mode", 6) === "signup" ? "signup" : "login";
    const phone = toE164(field(formData, "phone", 16));
    if (!phone) return { error: "input" };

    const name = field(formData, "name", 100);
    const city = field(formData, "city", 100);
    const pincode = field(formData, "pincode", 6);
    if (mode === "signup") {
        if (!name || !city || !PINCODE.test(pincode)) return { error: "input" };
        if (!consentGiven(formData)) return { error: "consent" };
    }

    const ip = clientIp(await headers());
    if (limited([[`otp:phone:${phone}`, 3, 10 * MINUTE], [`otp:ip:${ip}`, 10, 10 * MINUTE]])) return { error: "busy" };

    try {
        await sendPhoneOtp(phone, mode === "signup", new Date().toISOString(), name);
    } catch (error) {
        const unknownNumber = mode === "login" && error instanceof AuthError && error.status < 500 && error.status !== 429;
        if (!unknownNumber) return { error: errorKey("otp", error) };
    }
    return mode === "signup" ? { notice: "otp", phone, name, city, pincode } : { notice: "otp", phone };
}

/** Checks the SMS code, then starts the session. Signup mode also saves the profile fields. */
export async function verifyOtp(_prev: AuthState, formData: FormData): Promise<AuthState> {
    const { lang, next } = context(formData);
    const mode = field(formData, "mode", 6) === "signup" ? "signup" : "login";
    const phone = toE164(field(formData, "phone", 16));
    const code = field(formData, "code", 6);
    if (!phone || !OTP.test(code)) return { error: "input" };

    const name = field(formData, "name", 100);
    const city = field(formData, "city", 100);
    const pincode = field(formData, "pincode", 6);
    if (mode === "signup" && (!name || !city || !PINCODE.test(pincode))) return { error: "input" };

    const ip = clientIp(await headers());
    if (limited([[`otp:verify:${phone}`, 5, 10 * MINUTE], [`otp:verify-ip:${ip}`, 30, 10 * MINUTE]])) return { error: "busy" };

    let session: Session;
    try {
        session = await verifyPhoneOtp(phone, code);
    } catch (error) {
        await recordLoginEvent(phone, false, ip);
        const key = errorKey("otp", error);
        return { error: key === "invalid" ? "otpInvalid" : key };
    }
    if (await isBlocked(session.user.id)) {
        await revokeSession(session);
        await recordLoginEvent(phone, false, ip);
        return { error: "blocked" };
    }
    await recordLoginEvent(phone, true, ip);
    if (mode === "signup") await saveProfile(session.user.id, { full_name: name, phone, city, pincode });
    await startSession(session);
    await restoreLang(session.user.id);
    redirect(withLang(lang, next));
}

export async function logout(formData: FormData) {
    await endSession();
    redirect(withLang(context(formData).lang, "/"));
}
