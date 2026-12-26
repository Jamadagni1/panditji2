/** Supabase Auth (GoTrue) REST client. Edge-safe: only fetch. Uses the publishable key, never the secret key. */
export const ACCESS_COOKIE = "sb_access";
export const REFRESH_COOKIE = "sb_refresh";

export type GUser = {
    id: string;
    email?: string;
    phone?: string;
    email_confirmed_at?: string;
    user_metadata?: { full_name?: string; phone?: string; consent_at?: string };
};
export type Session = { access_token: string; refresh_token: string; expires_in: number; user: GUser };

export class AuthError extends Error {
    constructor(message: string, readonly status: number) {
        super(message);
    }
}

async function call(path: string, init: { method?: string; body?: unknown; token?: string } = {}) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY not set");

    const headers: Record<string, string> = { apikey: key, "Content-Type": "application/json" };
    if (init.token) headers.Authorization = `Bearer ${init.token}`;
    else if (!key.startsWith("sb_")) headers.Authorization = `Bearer ${key}`;

    const response = await fetch(`${url.replace(/\/$/, "")}/auth/v1/${path}`, {
        method: init.method ?? "POST",
        headers,
        body: init.body === undefined ? undefined : JSON.stringify(init.body),
        cache: "no-store",
        signal: AbortSignal.timeout(8000)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new AuthError(data.msg ?? data.error_description ?? data.message ?? `auth ${response.status}`, response.status);
    return data;
}

/** Resolves to a session, or null when the project requires email confirmation first. */
export async function signUp(email: string, password: string, fullName: string, phone: string): Promise<Session | null> {
    const data = await call("signup", { body: { email, password, data: { full_name: fullName, phone } } });
    return data.access_token ? data : null;
}

export type SignUpResult = { session: Session | null; userId: string };

/** Customer sign-up with the consent time in user metadata. `userId` is set even when confirmation is pending. */
export async function signUpAccount(email: string, password: string, fullName: string, phone: string, consentAt: string): Promise<SignUpResult> {
    const data = await call("signup", { body: { email, password, data: { full_name: fullName, phone, consent_at: consentAt } } });
    return { session: data.access_token ? data : null, userId: data.user?.id ?? data.id };
}

export const signIn = (email: string, password: string): Promise<Session> =>
    call("token?grant_type=password", { body: { email, password } });

/** Sends an SMS code. `createUser` false means an unknown number gets no account (the call still succeeds or fails the same way for the caller). */
export const sendPhoneOtp = (phone: string, createUser: boolean, consentAt?: string, fullName?: string): Promise<unknown> =>
    call("otp", {
        body: {
            phone,
            channel: "sms",
            create_user: createUser,
            data: createUser ? { full_name: fullName ?? "", phone, consent_at: consentAt ?? "" } : undefined
        }
    });

export const verifyPhoneOtp = (phone: string, token: string): Promise<Session> =>
    call("verify", { body: { phone, token, type: "sms" } });

export const refreshSession = (refreshToken: string): Promise<Session> =>
    call("token?grant_type=refresh_token", { body: { refresh_token: refreshToken } });

export const getUser = (accessToken: string): Promise<GUser> => call("user", { method: "GET", token: accessToken });

/** Public project settings; `mailer_autoconfirm` means sign-up emails are never verified. */
export const getAuthSettings = (): Promise<{ mailer_autoconfirm?: boolean }> => call("settings", { method: "GET" });

export const signOut = (accessToken: string) => call("logout", { token: accessToken });

type CookieOptions = { httpOnly: true; sameSite: "lax"; secure: boolean; path: "/"; maxAge: number };

/** [name, value, options] triples to set on a response or a cookie jar. */
export function sessionCookies(session: Session): [string, string, CookieOptions][] {
    const base = { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" } as const;
    return [
        // The access cookie expires just before the JWT does; its absence is the signal to refresh.
        [ACCESS_COOKIE, session.access_token, { ...base, maxAge: Math.max(60, session.expires_in - 60) }],
        [REFRESH_COOKIE, session.refresh_token, { ...base, maxAge: 60 * 60 * 24 * 30 }]
    ];
}
