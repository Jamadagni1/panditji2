import { insertRow } from "@/lib/supabase";

const SECRET_RE = /(sb_[A-Za-z0-9_]+|eyJ[\w-]+\.[\w-]+\.[\w-]+|Bearer\s+\S+)/g;

/** Drops query strings and anything that looks like a credential before a value is stored. */
const clean = (value: string, max: number) => value.replace(/\?\S*/g, "").replace(SECRET_RE, "[redacted]").slice(0, max);

export async function register() {}

/** Stores server-side render and route errors in error_logs. Never throws, so it cannot break a request. */
export async function onRequestError(error: { message?: string; digest?: string }, request: { path: string }) {
    try {
        await insertRow("error_logs", {
            path: clean(request.path, 500),
            message: clean(String(error.message ?? ""), 2000),
            digest: clean(String(error.digest ?? ""), 100)
        });
    } catch (logError) {
        console.error("error_logs insert failed", logError);
    }
}
