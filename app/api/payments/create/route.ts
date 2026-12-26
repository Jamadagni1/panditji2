import { NextResponse } from "next/server";
import { insertRow, selectRows } from "@/lib/supabase";
import { currentUser } from "@/lib/user-session";
import { rateLimit } from "@/lib/rate-limit";
import { createGatewayOrder, razorpayConfig } from "@/lib/razorpay";
import { loadTarget, UUID_RE, type PayTargetType } from "@/app/api/payments/settle";

export async function POST(request: Request) {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "login required" }, { status: 401 });
    if (!rateLimit(`pay-create:${user.id}`, 20, 10 * 60_000)) {
        return NextResponse.json({ error: "too many attempts, try again later" }, { status: 429 });
    }

    let body: Record<string, unknown>;
    try {
        body = Object(await request.json());
    } catch {
        return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
    }
    const targetType: PayTargetType | null = body.targetType === "order" || body.targetType === "booking" ? body.targetType : null;
    const targetId = typeof body.targetId === "string" && UUID_RE.test(body.targetId) ? body.targetId : null;
    if (!targetType || !targetId) return NextResponse.json({ error: "invalid payment target" }, { status: 400 });

    const cfg = razorpayConfig();
    if (!cfg) return NextResponse.json({ enabled: false });

    const target = await loadTarget(targetType, targetId);
    if (!target || target.user_id !== user.id) return NextResponse.json({ error: "not found" }, { status: 404 });
    if (target.paymentStatus === "paid") return NextResponse.json({ error: "already paid" }, { status: 409 });
    if (target.cancelled) return NextResponse.json({ error: "cancelled" }, { status: 409 });

    const amountPaise = target.payableAmountPaise;
    if (amountPaise === null) return NextResponse.json({ enabled: false });

    const open = await selectRows<{ gateway_order_id: string }>(
        "payments",
        `select=gateway_order_id&target_type=eq.${targetType}&target_id=eq.${targetId}&user_id=eq.${user.id}&status=eq.created&amount_paise=eq.${amountPaise}&order=created_at.desc&limit=1`
    );
    let gatewayOrderId = open[0]?.gateway_order_id;
    if (!gatewayOrderId) {
        try {
            gatewayOrderId = await createGatewayOrder(cfg, amountPaise, targetId);
        } catch (error) {
            console.error("razorpay order create failed", error);
            return NextResponse.json({ error: "payment gateway unavailable" }, { status: 502 });
        }
        await insertRow("payments", {
            user_id: user.id,
            target_type: targetType,
            target_id: targetId,
            amount_paise: amountPaise,
            gateway_order_id: gatewayOrderId,
            status: "created"
        });
    }

    return NextResponse.json({
        enabled: true,
        keyId: cfg.keyId,
        gatewayOrderId,
        amountPaise,
        currency: "INR"
    });
}
