"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { adminEmail } from "@/lib/admin-auth";
import { insertRow, selectRows, updateRow } from "@/lib/supabase";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PATH = "/admin/pandit-approvals";

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "").trim();
const withMsg = (key: "ok" | "err", msg: string) => `${PATH}?${key}=${encodeURIComponent(msg)}`;
const errMsg = (e: unknown) => (e instanceof Error ? e.message : "Operation failed.").slice(0, 240);

async function requireAdmin(): Promise<string> {
    const email = await adminEmail();
    if (!email) throw new Error("Unauthorized.");
    return email;
}

async function logAudit(entry: Record<string, unknown>) {
    try {
        await insertRow("audit_logs", entry);
    } catch {
        // audit_logs may not be migrated yet; never break admin approvals.
    }
}

function revalidateApprovals() {
    revalidatePath("/admin/pandit-approvals");
    revalidatePath("/pandit-booking");
    revalidatePath("/online-puja");
    revalidateTag("content");
}

export async function approvePandit(formData: FormData) {
    const admin = await requireAdmin();
    const id = text(formData, "id");
    if (!UUID.test(id)) redirect(withMsg("err", "Invalid pandit id."));
    let failure = "";
    try {
        await updateRow("pandits", id, {
            approval_status: "approved",
            active: true,
            rejection_reason: null
        });
        await logAudit({
            actor_type: "admin",
            actor_id: admin,
            action: "pandit_approved",
            entity_type: "pandits",
            entity_id: id
        });
    } catch (e) {
        failure = errMsg(e);
    }
    revalidateApprovals();
    redirect(failure ? withMsg("err", failure) : withMsg("ok", "Pandit approved and live."));
}

export async function rejectPandit(formData: FormData) {
    const admin = await requireAdmin();
    const id = text(formData, "id");
    const reason = text(formData, "reason").slice(0, 500);
    if (!UUID.test(id)) redirect(withMsg("err", "Invalid pandit id."));
    let failure = "";
    try {
        await updateRow("pandits", id, {
            approval_status: "rejected",
            active: false,
            rejection_reason: reason || null
        });
        await logAudit({
            actor_type: "admin",
            actor_id: admin,
            action: "pandit_rejected",
            entity_type: "pandits",
            entity_id: id,
            metadata: { reason: reason || null }
        });
    } catch (e) {
        failure = errMsg(e);
    }
    revalidateApprovals();
    redirect(failure ? withMsg("err", failure) : withMsg("ok", "Pandit rejected."));
}

export async function suspendPandit(formData: FormData) {
    const admin = await requireAdmin();
    const id = text(formData, "id");
    const reason = text(formData, "reason").slice(0, 500);
    if (!UUID.test(id)) redirect(withMsg("err", "Invalid pandit id."));
    let failure = "";
    try {
        await updateRow("pandits", id, {
            approval_status: "suspended",
            active: false,
            rejection_reason: reason || null
        });
        await logAudit({
            actor_type: "admin",
            actor_id: admin,
            action: "pandit_suspended",
            entity_type: "pandits",
            entity_id: id,
            metadata: { reason: reason || null }
        });
    } catch (e) {
        failure = errMsg(e);
    }
    revalidateApprovals();
    redirect(failure ? withMsg("err", failure) : withMsg("ok", "Pandit suspended."));
}

export async function approveListing(formData: FormData) {
    const admin = await requireAdmin();
    const id = text(formData, "id");
    if (!UUID.test(id)) redirect(withMsg("err", "Invalid listing id."));
    let failure = "";
    try {
        await updateRow("pandit_listings", id, {
            approval_status: "approved",
            active: true,
            rejection_reason: null
        });
        await logAudit({
            actor_type: "admin",
            actor_id: admin,
            action: "pandit_listing_approved",
            entity_type: "pandit_listings",
            entity_id: id
        });
    } catch (e) {
        failure = errMsg(e);
    }
    revalidateApprovals();
    redirect(failure ? withMsg("err", failure) : withMsg("ok", "Listing approved and published live."));
}

export async function rejectListing(formData: FormData) {
    const admin = await requireAdmin();
    const id = text(formData, "id");
    const reason = text(formData, "reason").slice(0, 500);
    if (!UUID.test(id)) redirect(withMsg("err", "Invalid listing id."));
    let failure = "";
    try {
        await updateRow("pandit_listings", id, {
            approval_status: "rejected",
            active: false,
            rejection_reason: reason || null
        });
        await logAudit({
            actor_type: "admin",
            actor_id: admin,
            action: "pandit_listing_rejected",
            entity_type: "pandit_listings",
            entity_id: id,
            metadata: { reason: reason || null }
        });
    } catch (e) {
        failure = errMsg(e);
    }
    revalidateApprovals();
    redirect(failure ? withMsg("err", failure) : withMsg("ok", "Listing rejected."));
}

export async function toggleListingActive(formData: FormData) {
    const admin = await requireAdmin();
    const id = text(formData, "id");
    if (!UUID.test(id)) redirect(withMsg("err", "Invalid listing id."));
    const desired = text(formData, "active");
    let failure = "";
    let nextActive = false;
    try {
        const rows = await selectRows<{ approval_status: string; active: boolean }>(
            "pandit_listings",
            `select=approval_status,active&id=eq.${encodeURIComponent(id)}&limit=1`
        );
        const current = rows[0];
        if (!current) throw new Error("Listing not found.");
        nextActive = desired === "true" ? true : desired === "false" ? false : !current.active;
        if (nextActive && current.approval_status !== "approved") {
            throw new Error("Only approved listings can be published live.");
        }
        await updateRow("pandit_listings", id, { active: nextActive });
        await logAudit({
            actor_type: "admin",
            actor_id: admin,
            action: nextActive ? "pandit_listing_published" : "pandit_listing_unpublished",
            entity_type: "pandit_listings",
            entity_id: id
        });
    } catch (e) {
        failure = errMsg(e);
    }
    revalidateApprovals();
    redirect(failure ? withMsg("err", failure) : withMsg("ok", nextActive ? "Listing published." : "Listing unpublished."));
}
