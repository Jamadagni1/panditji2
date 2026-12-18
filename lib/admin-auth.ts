import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { selectRows } from "@/lib/supabase";

export const ADMIN_COOKIE = "admin_session";
const TTL_MS = 12 * 60 * 60 * 1000;
export const SESSION_MAX_AGE = TTL_MS / 1000;

const secret = () => process.env.ADMIN_SESSION_SECRET ?? process.env.SUPABASE_SECRET_KEY ?? "";
const sign = (expires: string, user: string) => createHmac("sha256", secret()).update(`admin:${expires}:${user}`).digest("hex");

export const normalizeUser = (user: string) => user.trim().toLowerCase();

/** Stored in public.admin_users.password_hash as "scrypt$<salt>$<hashHex>" (scrypt, 32 bytes). */
const DUMMY = `scrypt$00$${"0".repeat(64)}`;

/** Checks id + password against the admin_users table in Supabase. */
export async function passwordLoginMatches(user: string, password: string): Promise<boolean | "setup"> {
    const name = normalizeUser(user);
    if (!/^[\w.@-]{1,100}$/.test(name) || password.length > 200) return false;
    let stored = DUMMY;
    let found = false;
    try {
        const rows = await selectRows<{ password_hash: string }>("admin_users", `select=password_hash&username=eq.${encodeURIComponent(name)}&limit=1`);
        if (rows[0]) {
            stored = rows[0].password_hash;
            found = true;
        }
    } catch (error) {
        console.error("admin login lookup failed", error);
        return "setup";
    }
    const [scheme, salt = "", hash = ""] = stored.split("$");
    if (scheme !== "scrypt" || !hash) return false;
    const actual = scryptSync(password, salt, 32);
    const expected = Buffer.from(hash, "hex");
    return actual.length === expected.length && timingSafeEqual(actual, expected) && found;
}

export function newSessionToken(user: string): string {
    const expires = String(Date.now() + TTL_MS);
    const name = normalizeUser(user);
    return `${expires}.${Buffer.from(name).toString("base64url")}.${sign(expires, name)}`;
}

/** The signed-in admin's id, or null. */
export async function adminEmail(): Promise<string | null> {
    const token = (await cookies()).get(ADMIN_COOKIE)?.value;
    if (!token || !secret()) return null;
    const [expires, who = "", sig = ""] = token.split(".");
    if (!/^\d+$/.test(expires) || Number(expires) < Date.now()) return null;
    const user = Buffer.from(who, "base64url").toString();
    const expected = sign(expires, user);
    if (sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    return user;
}
