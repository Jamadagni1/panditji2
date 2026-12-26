// ponytail: per-instance memory, so limits reset on cold start and are not shared; move to the DB or Redis if abused.
const hits = new Map<string, number[]>();

/** True when this call is allowed: at most `limit` calls per `windowMs` for `key`. */
export function rateLimit(key: string, limit: number, windowMs: number): boolean {
    const now = Date.now();
    if (hits.size > 10_000) hits.clear();
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= limit) return false;
    hits.set(key, [...recent, now]);
    return true;
}

export const clientIp = (headers: Headers): string => headers.get("x-forwarded-for")?.split(",")[0].trim().slice(0, 64) || "unknown";
