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

export async function setCustomerBlocked(formData: FormData) {
    const admin = await requireAdmin("customers");
    const id = text(formData, "id");
    const blocked = text(formData, "blocked") === "true";
    if (!UUID.test(id)) redirect(withMsg("/admin/customers", "err", "Invalid customer."));
    const back = `/admin/customers/${id}`;
    await updateRow("profiles", id, { blocked });
    await recordAudit(admin.username, blocked ? "customer_blocked" : "customer_unblocked", "customer", id);
    revalidatePath(back);
    revalidatePath("/admin/customers");
    redirect(withMsg(back, "ok", blocked ? "Account blocked." : "Account unblocked."));
}

/** approved = the account is blocked now and the retention cron erases the personal details after the grace period (30 days). Bookings and orders stay as business records. */
export async function resolveDeletionRequest(formData: FormData) {
    const admin = await requireAdmin("customers");
    const id = text(formData, "id");
    const outcome = text(formData, "outcome");
    const back = "/admin/customers";
    if (!UUID.test(id) || (outcome !== "approved" && outcome !== "rejected")) redirect(withMsg(back, "err", "Invalid request."));

    const [request] = await selectRows<{ user_id: string | null; phone: string | null; status: string }>(
        "account_deletion_requests",
        `select=user_id,phone,status&id=eq.${id}&limit=1`
    );
    if (!request || request.status !== "pending") redirect(withMsg(back, "err", "That request is not pending."));

    if (outcome === "approved" && request.user_id) await updateRow("profiles", request.user_id, { blocked: true });
    await updateRow("account_deletion_requests", id, { status: outcome }, "status=eq.pending");
    await recordAudit(admin.username, `deletion_request_${outcome}`, "account_deletion_request", id, { user_id: request.user_id });
    if (request.phone) {
        await notify({
            phone: request.phone,
            subject: "Panditji Seva account deletion",
            message:
                outcome === "approved"
                    ? "Your account deletion request is approved. Your personal details will be deleted after 30 days."
                    : "Your account deletion request was not approved. Please contact support for details."
        });
    }
    revalidatePath(back);
    if (request.user_id) revalidatePath(`/admin/customers/${request.user_id}`);
    redirect(withMsg(back, "ok", outcome === "approved" ? "Deletion request approved." : "Deletion request rejected."));
}
