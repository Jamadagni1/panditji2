import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { AdminArea } from "@/lib/admin-resources";
import { selectRows } from "@/lib/supabase";

export const ADMIN_COOKIE = "admin_session";
const TTL_MS = 12 * 60 * 60 * 1000;
export const SESSION_MAX_AGE = TTL_MS / 1000;

export const ADMIN_ROLES = ["super", "manager", "support", "finance"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];
export type AdminSession = { username: string; role: AdminRole };

const ALL_AREAS: readonly AdminArea[] = ["dashboard", "customers", "bookings", "catalogue", "vendors", "content", "payments", "activity", "admins"];

/** Which admin areas each role may open. Every page, action and route handler checks this, not only the nav. */
export const ROLE_AREAS: Record<AdminRole, readonly AdminArea[]> = {
    super: ALL_AREAS,
    manager: ["dashboard", "bookings", "catalogue", "vendors", "content"],
    support: ["dashboard", "customers", "bookings"],
    finance: ["dashboard", "payments"]
};

export const canAccess = (role: AdminRole, area: AdminArea): boolean => ROLE_AREAS[role].includes(area);

const secret = () => process.env.ADMIN_SESSION_SECRET ?? process.env.SUPABASE_SECRET_KEY ?? "";
const sign = (expires: string, user: string) => createHmac("sha256", secret()).update(`admin:${expires}:${user}`).digest("hex");

export const normalizeUser = (user: string) => user.trim().toLowerCase();

/** Stored in public.admin_users.password_hash as "scrypt$<salt>$<hashHex>" (scrypt, 32 bytes, salt is used as the literal string). */
const DUMMY = `scrypt$00$${"0".repeat(64)}`;

/** Builds a password_hash in the format checked by passwordLoginMatches. */
export function hashAdminPassword(password: string): string {
    const salt = randomBytes(16).toString("hex");
    return `scrypt$${salt}$${scryptSync(password, salt, 32).toString("hex")}`;
}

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

/** The signed session's username, or null. Does not check the role. */
async function sessionUsername(): Promise<string | null> {
    const token = (await cookies()).get(ADMIN_COOKIE)?.value;
    if (!token || !secret()) return null;
    const [expires, who = "", sig = ""] = token.split(".");
    if (!/^\d+$/.test(expires) || Number(expires) < Date.now()) return null;
    const user = Buffer.from(who, "base64url").toString();
    const expected = sign(expires, user);
    if (sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    return user;
}

/** Role read from admin_users on every request. A deleted admin loses access at once. A missing role column means super. */
async function roleFor(username: string): Promise<AdminRole | null> {
    const filter = `username=eq.${encodeURIComponent(username)}&limit=1`;
    try {
        const rows = await selectRows<{ username: string; role: string }>("admin_users", `select=username,role&${filter}`);
        if (!rows[0]) return null;
        return (ADMIN_ROLES as readonly string[]).includes(rows[0].role) ? (rows[0].role as AdminRole) : null;
    } catch (error) {
        const message = error instanceof Error ? error.message : "";
        if (/role/.test(message) && /does not exist|column/i.test(message)) {
            const rows = await selectRows<{ username: string }>("admin_users", `select=username&${filter}`);
            return rows[0] ? "super" : null;
        }
        console.error("admin role lookup failed", error);
        return null;
    }
}

/** The signed-in admin with role, or null when signed out. */
export async function currentAdmin(): Promise<AdminSession | null> {
    const username = await sessionUsername();
    if (!username) return null;
    const role = await roleFor(username);
    return role ? { username, role } : null;
}

/** For pages and server actions: signed-out visitors go to the login, roles without the area go back to the dashboard. */
export async function requireAdmin(area: AdminArea): Promise<AdminSession> {
    const admin = await currentAdmin();
    if (!admin) redirect("/admin");
    if (!canAccess(admin.role, area)) redirect(`/admin?err=${encodeURIComponent("Your role does not have access to that area.")}`);
    return admin;
}

/** For route handlers: returns the admin, or the reason to refuse. */
export async function apiAdmin(area: AdminArea): Promise<AdminSession | "unauthenticated" | "forbidden"> {
    const admin = await currentAdmin();
    if (!admin) return "unauthenticated";
    return canAccess(admin.role, area) ? admin : "forbidden";
}
