import { createHmac, timingSafeEqual } from "node:crypto";

/** Server-only. Razorpay REST API over fetch and HMAC checks over node:crypto. Never import from a client component. */
const API_BASE = "https://api.razorpay.com/v1";

export type RazorpayConfig = { keyId: string; keySecret: string; webhookSecret: string };

export type GatewayPayment = { id: string; orderId: string; amountPaise: number; currency: string; status: string };

/** Null until RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET are all set. */
export function razorpayConfig(): RazorpayConfig | null {
    const { RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET } = process.env;
    if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET || !RAZORPAY_WEBHOOK_SECRET) return null;
    return { keyId: RAZORPAY_KEY_ID, keySecret: RAZORPAY_KEY_SECRET, webhookSecret: RAZORPAY_WEBHOOK_SECRET };
}

const authHeader = (cfg: RazorpayConfig) => `Basic ${Buffer.from(`${cfg.keyId}:${cfg.keySecret}`).toString("base64")}`;

/** Creates a Razorpay order for an amount in paise and returns its id (order_...). Throws on any gateway error. */
export async function createGatewayOrder(cfg: RazorpayConfig, amountPaise: number, receipt: string): Promise<string> {
    const response = await fetch(`${API_BASE}/orders`, {
        method: "POST",
        headers: { Authorization: authHeader(cfg), "Content-Type": "application/json" },
        body: JSON.stringify({ amount: amountPaise, currency: "INR", receipt: receipt.slice(0, 40) }),
        cache: "no-store",
        signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) throw new Error(`razorpay order create ${response.status}: ${await response.text()}`);
    const data = (await response.json()) as { id?: unknown };
    if (typeof data.id !== "string" || !data.id) throw new Error("razorpay order id missing");
    return data.id;
}

/** Fetches a payment from Razorpay so amount and status come from the gateway, not from the client. */
export async function fetchGatewayPayment(cfg: RazorpayConfig, paymentId: string): Promise<GatewayPayment> {
    const response = await fetch(`${API_BASE}/payments/${encodeURIComponent(paymentId)}`, {
        headers: { Authorization: authHeader(cfg) },
        cache: "no-store",
        signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) throw new Error(`razorpay payment fetch ${response.status}`);
    const data = (await response.json()) as { id?: unknown; order_id?: unknown; amount?: unknown; currency?: unknown; status?: unknown };
    if (typeof data.id !== "string" || typeof data.order_id !== "string" || typeof data.amount !== "number" || typeof data.currency !== "string" || typeof data.status !== "string") {
        throw new Error("razorpay payment response malformed");
    }
    return { id: data.id, orderId: data.order_id, amountPaise: data.amount, currency: data.currency, status: data.status };
}

/** Refunds a captured payment in full (amount in paise) and returns the refund id (rfnd_...). Throws on any gateway error. */
export async function createGatewayRefund(cfg: RazorpayConfig, paymentId: string, amountPaise: number, receipt: string): Promise<string> {
    const response = await fetch(`${API_BASE}/payments/${encodeURIComponent(paymentId)}/refund`, {
        method: "POST",
        headers: { Authorization: authHeader(cfg), "Content-Type": "application/json" },
        body: JSON.stringify({ amount: amountPaise, speed: "normal", receipt: receipt.slice(0, 40) }),
        cache: "no-store",
        signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) throw new Error(`razorpay refund ${response.status}: ${await response.text()}`);
    const data = (await response.json()) as { id?: unknown };
    if (typeof data.id !== "string" || !data.id) throw new Error("razorpay refund id missing");
    return data.id;
}

const sameHex = (expected: string, given: string) => {
    const a = Buffer.from(expected, "utf8");
    const b = Buffer.from(given, "utf8");
    return a.length === b.length && timingSafeEqual(a, b);
};

/** Checkout handler signature: HMAC-SHA256 of "order_id|payment_id" with the key secret. */
export function verifyCheckoutSignature(cfg: RazorpayConfig, orderId: string, paymentId: string, signature: string): boolean {
    const expected = createHmac("sha256", cfg.keySecret).update(`${orderId}|${paymentId}`).digest("hex");
    return sameHex(expected, signature);
}

/** Webhook signature: HMAC-SHA256 of the raw request body with the webhook secret, sent in x-razorpay-signature. */
export function verifyWebhookSignature(cfg: RazorpayConfig, rawBody: string, signature: string): boolean {
    const expected = createHmac("sha256", cfg.webhookSecret).update(rawBody).digest("hex");
    return sameHex(expected, signature);
}
