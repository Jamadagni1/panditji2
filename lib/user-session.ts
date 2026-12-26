import { cookies } from "next/headers";
import { ACCESS_COOKIE, AuthError, REFRESH_COOKIE, Session, getUser, sessionCookies, signOut } from "@/lib/gotrue";
import { insertRow, selectRows } from "@/lib/supabase";

export type CurrentUser = { id: string; email: string; emailConfirmed: boolean; name: string; phone: string };

/** True when profiles.blocked is set. Before the scope migration the column is missing; that is the only error tolerated here. */
export async function isBlocked(userId: string): Promise<boolean> {
    try {
        const rows = await selectRows<{ blocked: boolean }>("profiles", `id=eq.${encodeURIComponent(userId)}&select=blocked`);
        return rows[0]?.blocked === true;
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (/blocked/.test(message) && /42703|does not exist/.test(message)) return false;
        throw error;
    }
}

/** Verifies the access cookie with Supabase. Null when logged out, the token is no longer valid, or the account is blocked. */
export async function currentUser(): Promise<CurrentUser | null> {
    const token = (await cookies()).get(ACCESS_COOKIE)?.value;
    if (!token) return null;
    try {
        const user = await getUser(token);
        if (await isBlocked(user.id)) return null;
        return {
            id: user.id,
            email: user.email ?? "",
            emailConfirmed: Boolean(user.email_confirmed_at),
            name: user.user_metadata?.full_name ?? "",
            phone: user.phone ?? user.user_metadata?.phone ?? ""
        };
    } catch (error) {
        if (error instanceof AuthError) return null;
        throw error;
    }
}

/** Best-effort audit row. A failed insert is logged, never thrown, so login itself is not blocked by it. */
export async function recordLoginEvent(actor: string, success: boolean, ip: string) {
    try {
        await insertRow("login_events", { actor: actor.slice(0, 200), kind: "customer", success, ip: ip.slice(0, 64) });
    } catch (error) {
        console.error("login event not recorded", error);
    }
}

export async function startSession(session: Session) {
    const jar = await cookies();
    for (const [name, value, options] of sessionCookies(session)) jar.set(name, value, options);
}

/** Revokes a session that must not be used (blocked account). Cookies are not set. */
export async function revokeSession(session: Session) {
    try {
        await signOut(session.access_token);
    } catch (error) {
        console.error("supabase revoke failed", error);
    }
}

export async function endSession() {
    const jar = await cookies();
    const token = jar.get(ACCESS_COOKIE)?.value;
    jar.delete(ACCESS_COOKIE);
    jar.delete(REFRESH_COOKIE);
    if (token) {
        try {
            await signOut(token);
        } catch (error) {
            // Cookies are already gone; a failed server-side revoke only leaves the token valid until it expires.
            console.error("supabase signout failed", error);
        }
    }
}
