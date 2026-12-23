import { cookies } from "next/headers";
import { ACCESS_COOKIE, AuthError, REFRESH_COOKIE, Session, getUser, sessionCookies, signOut } from "@/lib/gotrue";

export type CurrentUser = { id: string; email: string; emailConfirmed: boolean; name: string; phone: string };

/** Verifies the access cookie with Supabase. Null when logged out or the token is no longer valid. */
export async function currentUser(): Promise<CurrentUser | null> {
    const token = (await cookies()).get(ACCESS_COOKIE)?.value;
    if (!token) return null;
    try {
        const user = await getUser(token);
        return {
            id: user.id,
            email: user.email ?? "",
            emailConfirmed: Boolean(user.email_confirmed_at),
            name: user.user_metadata?.full_name ?? "",
            phone: user.user_metadata?.phone ?? ""
        };
    } catch (error) {
        if (error instanceof AuthError) return null;
        throw error;
    }
}

export async function startSession(session: Session) {
    const jar = await cookies();
    for (const [name, value, options] of sessionCookies(session)) jar.set(name, value, options);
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
