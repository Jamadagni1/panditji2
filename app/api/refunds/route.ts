import { NextResponse } from "next/server";
import { insertRowReturning, selectRows } from "@/lib/supabase";
import { currentUser } from "@/lib/user-session";
import { rateLimit } from "@/lib/rate-limit";
import { loadTarget, UUID_RE, type PayTargetType } from "@/app/api/payments/settle";

type RefundRow = {
    id: string;
    created_at: string;
    target_type: PayTargetType;
    target_id: string;
    reason: string;
    status: "requested" | "approved" | "rejected" | "refunded";
    admin_note: string;
};

export async function GET() {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "login required" }, { status: 401 });
    const rows = await selectRows<RefundRow>(
        "refund_requests",
        `select=id,created_at,target_type,target_id,reason,status,admin_note&user_id=eq.${user.id}&order=created_at.desc&limit=100`
    );
    return NextResponse.json({ requests: rows });
}

export async function POST(request: Request) {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "login required" }, { status: 401 });
    if (!rateLimit(`refund:${user.id}`, 10, 60 * 60_000)) {
        return NextResponse.json({ error: "too many requests, try again later" }, { status: 429 });
    }

    let body: Record<string, unknown>;
    try {
        body = Object(await request.json());
    } catch {
        return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
    }
    const targetType: PayTargetType | null = body.targetType === "order" || body.targetType === "booking" ? body.targetType : null;
    const targetId = typeof body.targetId === "string" && UUID_RE.test(body.targetId) ? body.targetId : null;
    const reason = typeof body.reason === "string" ? body.reason.trim() : "";
    if (!targetType || !targetId) return NextResponse.json({ error: "invalid refund target" }, { status: 400 });
    if (reason.length > 1000) return NextResponse.json({ error: "reason is too long" }, { status: 400 });

    const target = await loadTarget(targetType, targetId);
    if (!target || target.user_id !== user.id) return NextResponse.json({ error: "not found" }, { status: 404 });
    if (target.paymentStatus !== "paid") {
        return NextResponse.json({ error: "only paid orders and bookings can be refunded" }, { status: 409 });
    }

    const existing = await selectRows<{ id: string }>(
        "refund_requests",
        `select=id&target_type=eq.${targetType}&target_id=eq.${targetId}&limit=1`
    );
    if (existing.length > 0) return NextResponse.json({ error: "refund already requested" }, { status: 409 });

    let inserted: { id?: string } | undefined;
    try {
        inserted = await insertRowReturning<{ id?: string }>("refund_requests", {
            user_id: user.id,
            target_type: targetType,
            target_id: targetId,
            reason
        });
    } catch (error) {
        // The unique (target_type, target_id) constraint catches a request made in parallel.
        if (error instanceof Error && error.message.includes("23505")) {
            return NextResponse.json({ error: "refund already requested" }, { status: 409 });
        }
        console.error("refund request save failed", error);
        return NextResponse.json({ error: "could not save refund request" }, { status: 502 });
    }
    return NextResponse.json({ ok: true, id: inserted?.id ?? null }, { status: 201 });
}
