"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";
import { notify } from "@/lib/notify";
import { createGatewayRefund, razorpayConfig } from "@/lib/razorpay";
import { selectRows, updateRow } from "@/lib/supabase";
import { recordAudit } from "../audit";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const text = (formData: FormData, name: string) => String(formData.get(name) ?? "").trim();
const withMsg = (path: string, key: "ok" | "err", msg: string) => `${path}${path.includes("?") ? "&" : "?"}${key}=${encodeURIComponent(msg)}`;

const DECISIONS = {
    approve: { from: "requested", to: "approved", label: "Refund request approved." },
    reject: { from: "requested", to: "rejected", label: "Refund request rejected." },
    refunded: { from: "approved", to: "refunded", label: "Marked refunded." }
} as const;

/**
 * Sends the money back through Razorpay for the target's paid payment. Returns the refund id, or null when the
 * gateway is not configured or the target was paid outside the gateway (then the refund stays a manual step).
 * Throws when the gateway refuses, so the request stays approved and can be retried.
 */
async function refundAtGateway(targetType: "booking" | "order", targetId: string): Promise<string | null> {
    const cfg = razorpayConfig();
    if (!cfg) return null;
    const [payment] = await selectRows<{ id: string; gateway_payment_id: string | null; amount_paise: number }>(
        "payments",
        `select=id,gateway_payment_id,amount_paise&target_type=eq.${targetType}&target_id=eq.${targetId}&status=eq.paid&order=created_at.desc&limit=1`
    );
    if (!payment?.gateway_payment_id) return null;
    return createGatewayRefund(cfg, payment.gateway_payment_id, payment.amount_paise, targetId);
}

/** requested -> approved | rejected; approved -> refunded (calls the gateway refund when configured, then sets the booking or order payment_status and the payments row). */
export async function decideRefund(formData: FormData) {
    const admin = await requireAdmin("payments");
    const id = text(formData, "id");
    const decision = text(formData, "decision") as keyof typeof DECISIONS;
    const note = text(formData, "note").slice(0, 1000);
    const back = "/admin/refunds";
    if (!UUID.test(id) || !(decision in DECISIONS)) redirect(withMsg(back, "err", "Invalid refund action."));
    const step = DECISIONS[decision];

    const [row] = await selectRows<{ target_type: "booking" | "order"; target_id: string; status: string }>(
        "refund_requests",
        `select=target_type,target_id,status&id=eq.${id}&limit=1`
    );
    if (!row) redirect(withMsg(back, "err", "Refund request not found."));
    if (row.status !== step.from) redirect(withMsg(back, "err", `Cannot do this to a request that is ${row.status}.`));

    const table = row.target_type === "order" ? "orders" : "bookings";
    let gatewayRefundId: string | null = null;
    if (step.to === "refunded") {
        try {
            gatewayRefundId = await refundAtGateway(row.target_type, row.target_id);
        } catch (error) {
            console.error("razorpay refund failed", error);
            redirect(withMsg(back, "err", "Gateway refund failed. The request is still approved; try again."));
        }
    }

    const notePatch = note ? { admin_note: note } : {};
    if (gatewayRefundId) {
        try {
            await updateRow("refund_requests", id, { status: step.to, ...notePatch, gateway_refund_id: gatewayRefundId }, `status=eq.${step.from}`);
        } catch (error) {
            // Column missing (migration not applied): keep the status change, log the refund id for manual follow-up.
            console.error("refund id not stored", gatewayRefundId, error);
            await updateRow("refund_requests", id, { status: step.to, ...notePatch }, `status=eq.${step.from}`);
        }
    } else {
        await updateRow("refund_requests", id, { status: step.to, ...notePatch }, `status=eq.${step.from}`);
    }

    if (step.to === "refunded") {
        await updateRow(table, row.target_id, {
            payment_status: "refunded",
            ...(table === "bookings" ? { tracking_stage: "cancelled" } : {})
        });
        await updateRow("payments", row.target_id, { status: "refunded" }, `target_type=eq.${row.target_type}&status=eq.paid`, "target_id");
    }

    const [target] = await selectRows<{ phone: string }>(table, `select=phone&id=eq.${row.target_id}&limit=1`);
    if (target) {
        await notify({
            phone: target.phone,
            subject: "Panditji Seva refund update",
            message: `Your refund request is now ${step.to}.${step.to === "refunded" ? " The amount has been sent back to your original payment method." : ""}`
        });
    }
    await recordAudit(admin.username, `refund_${step.to}`, "refund_request", id, { target_type: row.target_type, target_id: row.target_id, note });
    revalidatePath(back);
    redirect(withMsg(back, "ok", step.label));
}
