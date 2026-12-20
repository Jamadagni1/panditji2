/** Server-only: uses the secret key. Never import this from a client component. */
async function rest(path: string, init: { method: string; body?: unknown; prefer?: string; revalidate?: number }) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY;
    if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SECRET_KEY not set");

    const headers: Record<string, string> = { apikey: key, "Content-Type": "application/json" };
    if (init.prefer) headers.Prefer = init.prefer;
    // Legacy service_role keys are JWTs and also need the Authorization header; sb_secret_ keys must not send it.
    if (!key.startsWith("sb_")) headers.Authorization = `Bearer ${key}`;

    const response = await fetch(`${url.replace(/\/$/, "")}/rest/v1/${path}`, {
        method: init.method,
        headers,
        body: init.body === undefined ? undefined : JSON.stringify(init.body),
        // Public content reads are cached and purged by revalidateTag("content") when the admin saves.
        ...(init.revalidate ? { next: { revalidate: init.revalidate, tags: ["content"] } } : { cache: "no-store" as const }),
        signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) throw new Error(`supabase ${init.method} ${path} ${response.status}: ${await response.text()}`);
    return response;
}

export async function insertRow(table: string, row: Record<string, unknown> | Record<string, unknown>[]) {
    await rest(table, { method: "POST", body: row, prefer: "return=minimal" });
}

export async function insertRowReturning<T>(table: string, row: Record<string, unknown>): Promise<T | undefined> {
    const response = await rest(table, { method: "POST", body: row, prefer: "return=representation" });
    const rows = (await response.json()) as T[];
    return rows[0];
}

/** `query` is a PostgREST query string, e.g. "status=eq.new&order=created_at.desc". */
export async function selectRows<T>(table: string, query = "", revalidate?: number): Promise<T[]> {
    return (await rest(`${table}?${query}`, { method: "GET", revalidate })).json();
}

/** `extra` is an additional PostgREST filter, e.g. "user_id=eq.<uuid>", ANDed with the id match. */
export async function updateRow(table: string, id: string, patch: Record<string, unknown>, extra = "", pk = "id") {
    await rest(`${table}?${pk}=eq.${encodeURIComponent(id)}${extra && `&${extra}`}`, { method: "PATCH", body: patch, prefer: "return=minimal" });
}

export async function deleteRow(table: string, id: string, pk = "id") {
    await rest(`${table}?${pk}=eq.${encodeURIComponent(id)}`, { method: "DELETE", prefer: "return=minimal" });
}

/** Insert, or update the row whose `conflict` column matches. */
export async function upsertRow(table: string, row: Record<string, unknown>, conflict: string) {
    await rest(`${table}?on_conflict=${conflict}`, { method: "POST", body: row, prefer: "resolution=merge-duplicates,return=minimal" });
}

/** Supabase Storage (bucket "media", public). Secret key only. */
export async function storage(path: string, init: { method: string; body?: BodyInit; contentType?: string }) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY;
    if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SECRET_KEY not set");
    const headers: Record<string, string> = { apikey: key };
    if (!key.startsWith("sb_")) headers.Authorization = `Bearer ${key}`;
    if (init.contentType) headers["Content-Type"] = init.contentType;
    const response = await fetch(`${url.replace(/\/$/, "")}/storage/v1/${path}`, {
        method: init.method,
        headers,
        body: init.body,
        cache: "no-store",
        signal: AbortSignal.timeout(30000)
    });
    if (!response.ok) throw new Error(`storage ${init.method} ${path} ${response.status}: ${await response.text()}`);
    return response;
}

export const mediaUrl = (name: string) => `${process.env.SUPABASE_URL?.replace(/\/$/, "")}/storage/v1/object/public/media/${encodeURIComponent(name)}`;
