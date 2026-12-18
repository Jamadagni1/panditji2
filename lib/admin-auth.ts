import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "admin_session";
const TTL_MS = 12 * 60 * 60 * 1000;
export const SESSION_MAX_AGE = TTL_MS / 1000;

const secret = () => process.env.ADMIN_SESSION_SECRET ?? process.env.SUPABASE_SECRET_KEY ?? "";
const sign = (expires: string, email: string) => createHmac("sha256", secret()).update(`admin:${expires}:${email}`).digest("hex");

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

export function isAllowedEmail(email: string): boolean {
    const allowed = (process.env.ADMIN_EMAILS ?? "").split(",").map(normalizeEmail).filter(Boolean);
    return allowed.includes(normalizeEmail(email));
}

const digest = (v: string) => createHash("sha256").update(v).digest();

/** Id + password login from ADMIN_USER / ADMIN_PASSWORD env (kept out of the repo). */
export function passwordLoginMatches(user: string, password: string): boolean {
    const u = process.env.ADMIN_USER;
    const p = process.env.ADMIN_PASSWORD;
    if (!u || !p) return false;
    const a = timingSafeEqual(digest(normalizeEmail(user)), digest(normalizeEmail(u)));
    const b = timingSafeEqual(digest(password), digest(p));
    return a && b;
}

const isPasswordUser = (id: string) => !!process.env.ADMIN_USER && normalizeEmail(id) === normalizeEmail(process.env.ADMIN_USER);

export function newSessionToken(email: string): string {
    const expires = String(Date.now() + TTL_MS);
    const who = Buffer.from(normalizeEmail(email)).toString("base64url");
    return `${expires}.${who}.${sign(expires, normalizeEmail(email))}`;
}

/** The signed-in admin's email, or null. */
export async function adminEmail(): Promise<string | null> {
    const token = (await cookies()).get(ADMIN_COOKIE)?.value;
    if (!token || !secret()) return null;
    const [expires, who = "", sig = ""] = token.split(".");
    if (!/^\d+$/.test(expires) || Number(expires) < Date.now()) return null;
    const email = Buffer.from(who, "base64url").toString();
    const expected = sign(expires, email);
    if (sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    return isAllowedEmail(email) || isPasswordUser(email) ? email : null;
}

export const isAdmin = async () => (await adminEmail()) !== null;
