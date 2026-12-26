import { NextResponse } from "next/server";
import { razorpayConfig, verifyWebhookSignature } from "@/lib/razorpay";
import { findPaymentByGatewayOrder, settlePayment } from "@/app/api/payments/settle";

type PaymentEntity = { id?: unknown; order_id?: unknown; amount?: unknown; currency?: unknown; status?: unknown };
type WebhookEvent = { event?: unknown; payload?: { payment?: { entity?: PaymentEntity } } };

const CAPTURE_EVENTS = new Set(["payment.captured", "order.paid"]);

export async function POST(request: Request) {
    const cfg = razorpayConfig();
    if (!cfg) return NextResponse.json({ error: "online payment is not configured" }, { status: 503 });

    // Verify against the exact raw body; re-serialised JSON would not match the signature.
    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature") ?? "";
    if (!signature || !verifyWebhookSignature(cfg, rawBody, signature)) {
        return NextResponse.json({ error: "invalid signature" }, { status: 400 });
    }

    let event: WebhookEvent;
    try {
        event = JSON.parse(rawBody) as WebhookEvent;
    } catch {
        return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
    }
    if (typeof event.event !== "string" || !CAPTURE_EVENTS.has(event.event)) {
        return NextResponse.json({ ok: true, ignored: true });
    }

    const entity = event.payload?.payment?.entity;
    if (
        !entity ||
        typeof entity.id !== "string" ||
        typeof entity.order_id !== "string" ||
        typeof entity.amount !== "number" ||
        typeof entity.currency !== "string" ||
        entity.status !== "captured"
    ) {
        return NextResponse.json({ ok: true, ignored: true });
    }

    const payment = await findPaymentByGatewayOrder(entity.order_id);
    if (!payment) return NextResponse.json({ ok: true, ignored: true });

    if (entity.amount !== payment.amount_paise || entity.currency !== "INR") {
        console.error("razorpay webhook amount mismatch", { orderId: entity.order_id, paymentId: entity.id });
        return NextResponse.json({ error: "amount mismatch" }, { status: 400 });
    }

    const result = await settlePayment(payment, entity.id);
    return NextResponse.json({ ok: true, result });
}
