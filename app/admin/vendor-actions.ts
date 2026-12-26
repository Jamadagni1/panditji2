"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";
import { insertRow, updateRow } from "@/lib/supabase";
import { recordAudit } from "./audit";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const text = (formData: FormData, name: string) => String(formData.get(name) ?? "").trim();
const withMsg = (path: string, key: "ok" | "err", msg: string) =>
    `${path}${path.includes("?") ? "&" : "?"}${key}=${encodeURIComponent(msg)}`;
const message = (e: unknown) => (e instanceof Error ? e.message : "failed").slice(0, 300);

async function requireAdminEmail(): Promise<string> {
    const admin = await requireAdmin("vendors");
    return admin.username;
}

async function setVendorStatus(
    formData: FormData,
    status: "approved" | "rejected" | "suspended",
    active: boolean,
    action: string,
    label: string
) {
    const email = await requireAdminEmail();
    const id = text(formData, "id");
    const note = text(formData, "note").slice(0, 500);
    if (!UUID.test(id)) redirect(withMsg("/admin/vendors", "err", "Invalid vendor ID."));

    let failure = "";
    try {
        await updateRow("vendors", id, { status, active });
        try {
            await insertRow("audit_logs", {
                actor: email,
                action,
                target_type: "vendor",
                target_id: id,
                meta: { status, active, ...(note ? { note } : {}) }
            });
        } catch (auditErr) {
            console.error("vendor audit log failed", auditErr);
        }
    } catch (e) {
        failure = message(e);
    }

    revalidatePath("/admin/vendors");
    revalidatePath("/admin");
    redirect(failure ? withMsg("/admin/vendors", "err", failure) : withMsg("/admin/vendors", "ok", `Vendor ${label}.`));
}

export async function approveVendor(formData: FormData) {
    return setVendorStatus(formData, "approved", true, "vendor_approved", "approved & activated");
}

export async function rejectVendor(formData: FormData) {
    return setVendorStatus(formData, "rejected", false, "vendor_rejected", "rejected");
}

export async function suspendVendor(formData: FormData) {
    return setVendorStatus(formData, "suspended", false, "vendor_suspended", "suspended");
}

export async function toggleVendorFeatured(formData: FormData) {
    const admin = await requireAdmin("vendors");
    const id = text(formData, "id");
    const featured = text(formData, "featured") === "true";
    if (!UUID.test(id)) redirect(withMsg("/admin/vendors", "err", "Invalid vendor ID."));
    await updateRow("vendors", id, { featured });
    await recordAudit(admin.username, featured ? "vendor_featured" : "vendor_unfeatured", "vendor", id);
    revalidatePath("/admin/vendors");
    redirect(withMsg("/admin/vendors", "ok", featured ? "Vendor marked featured." : "Vendor removed from featured."));
}
