import { NextResponse } from "next/server";
import { currentUser } from "@/lib/user-session";
import { rateLimit } from "@/lib/rate-limit";
import { fetchGatewayPayment, razorpayConfig, verifyCheckoutSignature, type GatewayPayment } from "@/lib/razorpay";
import { findPaymentByGatewayOrder, settlePayment } from "@/app/api/payments/settle";

const short = (value: unknown, max: number) => (typeof value === "string" && value.length > 0 && value.length <= max ? value : "");

export async function POST(request: Request) {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "login required" }, { status: 401 });
    if (!rateLimit(`pay-verify:${user.id}`, 30, 10 * 60_000)) {
        return NextResponse.json({ error: "too many attempts, try again later" }, { status: 429 });
    }

    let body: Record<string, unknown>;
    try {
        body = Object(await request.json());
    } catch {
        return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
    }
    const gatewayOrderId = short(body.gatewayOrderId, 100);
    const paymentId = short(body.paymentId, 100);
    const signature = short(body.signature, 200);
    if (!gatewayOrderId || !paymentId || !signature) return NextResponse.json({ error: "invalid payment response" }, { status: 400 });

    const cfg = razorpayConfig();
    if (!cfg) return NextResponse.json({ error: "online payment is not configured" }, { status: 503 });

    const payment = await findPaymentByGatewayOrder(gatewayOrderId);
    if (!payment || payment.user_id !== user.id) return NextResponse.json({ error: "not found" }, { status: 404 });
    if (!verifyCheckoutSignature(cfg, gatewayOrderId, paymentId, signature)) {
        return NextResponse.json({ error: "invalid signature" }, { status: 400 });
    }
    if (payment.status === "paid") return NextResponse.json({ status: "paid" });

    let gatewayPayment: GatewayPayment;
    try {
        gatewayPayment = await fetchGatewayPayment(cfg, paymentId);
    } catch (error) {
        console.error("razorpay payment fetch failed", error);
        return NextResponse.json({ error: "could not confirm payment" }, { status: 502 });
    }
    if (
        gatewayPayment.orderId !== gatewayOrderId ||
        gatewayPayment.amountPaise !== payment.amount_paise ||
        gatewayPayment.currency !== "INR"
    ) {
        console.error("razorpay payment mismatch", { gatewayOrderId, paymentId });
        return NextResponse.json({ error: "payment does not match order" }, { status: 400 });
    }
    if (gatewayPayment.status !== "captured") {
        return NextResponse.json({ status: "pending" }, { status: 202 });
    }

    await settlePayment(payment, paymentId);
    return NextResponse.json({ status: "paid" });
}
