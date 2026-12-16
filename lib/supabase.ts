/** Server-only: uses the secret key. Never import this from a client component. */
export async function insertRow(table: string, row: Record<string, unknown>) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY;
    if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SECRET_KEY not set");

    const headers: Record<string, string> = {
        apikey: key,
        "Content-Type": "application/json",
        Prefer: "return=minimal"
    };
    // Legacy service_role keys are JWTs and also need the Authorization header; sb_secret_ keys must not send it.
    if (!key.startsWith("sb_")) headers.Authorization = `Bearer ${key}`;

    const response = await fetch(`${url.replace(/\/$/, "")}/rest/v1/${table}`, {
        method: "POST",
        headers,
        body: JSON.stringify(row),
        cache: "no-store",
        signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) throw new Error(`supabase insert ${table} ${response.status}: ${await response.text()}`);
}
