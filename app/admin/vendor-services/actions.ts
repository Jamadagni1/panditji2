"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";
import { updateRow } from "@/lib/supabase";
import { recordAudit } from "../audit";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const text = (formData: FormData, name: string) => String(formData.get(name) ?? "").trim();
const withMsg = (path: string, key: "ok" | "err", msg: string) => `${path}${path.includes("?") ? "&" : "?"}${key}=${encodeURIComponent(msg)}`;

/** Approve or reject a vendor-submitted service. Only rows with a vendor_id that are still pending can change. */
export async function reviewVendorService(formData: FormData) {
    const admin = await requireAdmin("vendors");
    const id = text(formData, "id");
    const decision = text(formData, "decision");
    const back = "/admin/vendor-services";
    if (!UUID.test(id) || (decision !== "approve" && decision !== "reject")) redirect(withMsg(back, "err", "Invalid service decision."));

    const approval = decision === "approve" ? "approved" : "rejected";
    await updateRow(
        "service_catalog",
        id,
        { approval_status: approval, active: approval === "approved" },
        "approval_status=eq.pending&vendor_id=not.is.null"
    );
    await recordAudit(admin.username, `vendor_service_${approval}`, "service", id);
    revalidatePath(back);
    revalidatePath("/services");
    redirect(withMsg(back, "ok", approval === "approved" ? "Service approved and listed." : "Service rejected."));
}

/** Show or hide an approved vendor service on the site. */
export async function setVendorServiceActive(formData: FormData) {
    const admin = await requireAdmin("vendors");
    const id = text(formData, "id");
    const active = text(formData, "active") === "true";
    const back = "/admin/vendor-services";
    if (!UUID.test(id)) redirect(withMsg(back, "err", "Invalid service."));

    await updateRow("service_catalog", id, { active }, "approval_status=eq.approved&vendor_id=not.is.null");
    await recordAudit(admin.username, active ? "vendor_service_activated" : "vendor_service_deactivated", "service", id);
    revalidatePath(back);
    revalidatePath("/services");
    redirect(withMsg(back, "ok", active ? "Service is live." : "Service hidden."));
}
