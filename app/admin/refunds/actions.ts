"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";
import { notify } from "@/lib/notify";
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

/** requested -> approved | rejected; approved -> refunded (also sets the booking or order payment_status and the payments row). */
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

    await updateRow("refund_requests", id, { status: step.to, ...(note ? { admin_note: note } : {}) }, `status=eq.${step.from}`);

    const table = row.target_type === "order" ? "orders" : "bookings";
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
