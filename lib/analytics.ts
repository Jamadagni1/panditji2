type Gtag = (command: "event", name: string, params: Record<string, string>) => void;

const NAME_RE = /^[a-z][a-z0-9_]{0,39}$/;
const MAX_VALUE = 100;

/**
 * Sends one GA4 event from the browser. Names and params are short labels such as
 * { location: "mobile_bar" } or { step: "2" }. Never pass a name, phone, email, address or id.
 * Does nothing when GA is off, blocked, or the code runs on the server.
 */
export function track(event: string, params: Record<string, string> = {}): void {
    if (typeof window === "undefined" || !NAME_RE.test(event)) return;
    const gtag = (window as Window & { gtag?: Gtag }).gtag;
    if (typeof gtag !== "function") return;
    const clean: Record<string, string> = {};
    for (const [key, value] of Object.entries(params)) {
        if (NAME_RE.test(key)) clean[key] = String(value).slice(0, MAX_VALUE);
    }
    gtag("event", event, clean);
}
