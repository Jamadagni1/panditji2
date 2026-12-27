/**
 * Booking forms send logged-out users to /login. loginHref puts the current selection into the `next`
 * path so it survives the sign-in round trip; readReturnSelection reads it back on the form's mount.
 * Keep values short: login's safeNext drops a `next` longer than 300 characters.
 */
export function loginHref(path: string, selection: Record<string, string | number | null | undefined>, signup = false): string {
    const hashAt = path.indexOf("#");
    const base = hashAt >= 0 ? path.slice(0, hashAt) : path;
    const hash = hashAt >= 0 ? path.slice(hashAt) : "";
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(selection)) {
        if (value !== null && value !== undefined && String(value) !== "") query.set(key, String(value));
    }
    const qs = query.toString();
    const next = `${base}${qs ? `?${qs}` : ""}${hash}`;
    return `/login?${signup ? "tab=signup&" : ""}next=${encodeURIComponent(next)}`;
}

/** Client only. Returns the listed keys that are present in the current URL. */
export function readReturnSelection(keys: readonly string[]): Record<string, string> {
    const params = new URLSearchParams(window.location.search);
    const out: Record<string, string> = {};
    for (const key of keys) {
        const value = params.get(key);
        if (value) out[key] = value;
    }
    return out;
}
