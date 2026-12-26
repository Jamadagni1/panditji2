"use client";

/** Client-only. Opens Razorpay Checkout for a saved order or booking and confirms the payment with the server. */
export type PayTargetType = "order" | "booking";
export type PayResult = "paid" | "unavailable" | "failed";

const CHECKOUT_SRC = "https://checkout.razorpay.com/v1/checkout.js";

type RazorpaySuccess = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
type RazorpayInstance = { open: () => void; on: (event: "payment.failed", cb: () => void) => void };
type RazorpayConstructor = new (options: Record<string, unknown>) => RazorpayInstance;

declare global {
    interface Window {
        Razorpay?: RazorpayConstructor;
    }
}

let checkoutScript: Promise<void> | null = null;

function loadCheckout(): Promise<void> {
    if (window.Razorpay) return Promise.resolve();
    if (!checkoutScript) {
        checkoutScript = new Promise<void>((resolve, reject) => {
            const script = document.createElement("script");
            script.src = CHECKOUT_SRC;
            script.async = true;
            script.onload = () => resolve();
            script.onerror = () => {
                script.remove();
                checkoutScript = null;
                reject(new Error("Razorpay checkout script failed to load"));
            };
            document.head.appendChild(script);
        });
    }
    return checkoutScript;
}

async function confirmPayment(response: RazorpaySuccess): Promise<PayResult> {
    try {
        const res = await fetch("/api/payments/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                gatewayOrderId: response.razorpay_order_id,
                paymentId: response.razorpay_payment_id,
                signature: response.razorpay_signature
            })
        });
        if (!res.ok) return "failed";
        const data = (await res.json()) as { status?: string };
        return data.status === "paid" ? "paid" : "failed";
    } catch {
        return "failed";
    }
}

/**
 * Starts online payment for one of the signed-in user's orders or bookings.
 * "unavailable": gateway is not configured or the amount is not verified, so the caller should fall back to WhatsApp.
 * "failed": the payment was cancelled, declined or could not be confirmed.
 */
export async function payFor(targetType: PayTargetType, targetId: string): Promise<PayResult> {
    let created: { enabled?: boolean; keyId?: string; gatewayOrderId?: string; amountPaise?: number; currency?: string };
    try {
        const res = await fetch("/api/payments/create", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ targetType, targetId })
        });
        if (!res.ok) return "failed";
        created = await res.json();
    } catch {
        return "failed";
    }
    if (!created.enabled) return "unavailable";
    if (!created.keyId || !created.gatewayOrderId || !created.amountPaise) return "failed";

    try {
        await loadCheckout();
    } catch {
        return "failed";
    }
    const Checkout = window.Razorpay;
    if (!Checkout) return "failed";

    return new Promise<PayResult>((resolve) => {
        let handling = false;
        const checkout = new Checkout({
            key: created.keyId,
            amount: created.amountPaise,
            currency: created.currency ?? "INR",
            order_id: created.gatewayOrderId,
            name: "Panditji Seva",
            description: targetType === "order" ? "Puja samagri and services order" : "Pandit booking",
            handler: (response: RazorpaySuccess) => {
                handling = true;
                void confirmPayment(response).then(resolve);
            },
            modal: {
                ondismiss: () => {
                    if (!handling) resolve("failed");
                }
            }
        });
        checkout.on("payment.failed", () => {
            if (!handling) resolve("failed");
        });
        checkout.open();
    });
}
