import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "admin_session";
const TTL_MS = 12 * 60 * 60 * 1000;

const sign = (expires: string, password: string) => createHmac("sha256", password).update(`admin:${expires}`).digest("hex");
const digest = (s: string) => createHash("sha256").update(s).digest();

export function passwordMatches(input: string): boolean {
    const password = process.env.ADMIN_PASSWORD;
    if (!password) return false;
    return timingSafeEqual(digest(input), digest(password));
}

export function newSessionToken(): string {
    const expires = String(Date.now() + TTL_MS);
    return `${expires}.${sign(expires, process.env.ADMIN_PASSWORD ?? "")}`;
}

export const SESSION_MAX_AGE = TTL_MS / 1000;

export async function isAdmin(): Promise<boolean> {
    const password = process.env.ADMIN_PASSWORD;
    const token = (await cookies()).get(ADMIN_COOKIE)?.value;
    if (!password || !token) return false;
    const [expires, sig = ""] = token.split(".");
    if (!/^\d+$/.test(expires) || Number(expires) < Date.now()) return false;
    const expected = sign(expires, password);
    return sig.length === expected.length && timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
}
