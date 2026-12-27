import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

// Daily retention job, called by Vercel Cron (vercel.json). Vercel sends "Authorization: Bearer $CRON_SECRET".
// Fails closed: with CRON_SECRET unset, every request is refused.
//
// What it touches, and nothing else:
// - login_events older than LOGIN_EVENT_DAYS: deleted (they hold the login email or phone).
// - error_logs older than ERROR_LOG_DAYS: deleted.
// - account_deletion_requests with status 'approved' older than DELETION_GRACE_DAYS: user_id, email, phone and reason
//   are cleared and status becomes 'completed'. The row stays for the audit trail. The auth user and profiles row
//   are NOT removed here; that stays a manual admin step.

const LOGIN_EVENT_DAYS = 180;
const ERROR_LOG_DAYS = 90;
const DELETION_GRACE_DAYS = 30;
const DAY_MS = 86_400_000;

/** True only when CRON_SECRET is set and the header matches it exactly. */
function authorized(header: string | null): boolean {
    const secret = process.env.CRON_SECRET;
    if (!secret || !header) return false;
    const expected = Buffer.from(`Bearer ${secret}`);
    const given = Buffer.from(header);
    return given.length === expected.length && timingSafeEqual(given, expected);
}

const cutoff = (days: number) => encodeURIComponent(new Date(Date.now() - days * DAY_MS).toISOString());

/** Set-based PATCH or DELETE through PostgREST. Returns the number of rows touched. Server-only (secret key). */
async function sb(path: string, method: "PATCH" | "DELETE", body?: Record<string, unknown>): Promise<number> {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY;
    if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SECRET_KEY not set");

    const headers: Record<string, string> = { apikey: key, "Content-Type": "application/json", Prefer: "return=representation" };
    // Legacy service_role keys are JWTs and also need the Authorization header; sb_secret_ keys must not send it.
    if (!key.startsWith("sb_")) headers.Authorization = `Bearer ${key}`;

    const response = await fetch(`${url.replace(/\/$/, "")}/rest/v1/${path}&select=id`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        cache: "no-store",
        signal: AbortSignal.timeout(20_000)
    });
    if (!response.ok) throw new Error(`supabase ${method} ${path} ${response.status}: ${await response.text()}`);
    return ((await response.json()) as unknown[]).length;
}

export async function GET(request: NextRequest) {
    if (!authorized(request.headers.get("authorization"))) {
        return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
    try {
        const anonymised = await sb(
            `account_deletion_requests?status=eq.approved&created_at=lt.${cutoff(DELETION_GRACE_DAYS)}`,
            "PATCH",
            { user_id: null, email: null, phone: null, reason: "", status: "completed" }
        );
        const loginEvents = await sb(`login_events?created_at=lt.${cutoff(LOGIN_EVENT_DAYS)}`, "DELETE");
        const errorLogs = await sb(`error_logs?created_at=lt.${cutoff(ERROR_LOG_DAYS)}`, "DELETE");
        return NextResponse.json({ anonymised_deletion_requests: anonymised, deleted_login_events: loginEvents, deleted_error_logs: errorLogs });
    } catch (error) {
        console.error("retention job failed", error);
        return NextResponse.json({ error: "retention failed" }, { status: 500 });
    }
}
