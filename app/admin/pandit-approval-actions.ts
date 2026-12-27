"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin as requireAdminArea } from "@/lib/admin-auth";
import { revalidatePanditContent } from "@/lib/pandit-revalidate";
import { deleteRow, insertRow, selectRows, updateRow } from "@/lib/supabase";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PATH = "/admin/pandit-approvals";

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "").trim();
const withMsg = (key: "ok" | "err", msg: string) => `${PATH}?${key}=${encodeURIComponent(msg)}`;
const errMsg = (e: unknown) => (e instanceof Error ? e.message : "Operation failed.").slice(0, 240);

async function requireAdmin(): Promise<string> {
    const admin = await requireAdminArea("vendors");
    return admin.username;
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
    revalidatePanditContent();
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
            actor: admin,
            action: "pandit_approved",
            target_type: "pandit",
            target_id: id,
            meta: { actor_type: "admin" }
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
            actor: admin,
            action: "pandit_rejected",
            target_type: "pandit",
            target_id: id,
            meta: { actor_type: "admin", reason: reason || null }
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
            actor: admin,
            action: "pandit_suspended",
            target_type: "pandit",
            target_id: id,
            meta: { actor_type: "admin", reason: reason || null }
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
            actor: admin,
            action: "pandit_listing_approved",
            target_type: "pandit_listing",
            target_id: id,
            meta: { actor_type: "admin" }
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
            actor: admin,
            action: "pandit_listing_rejected",
            target_type: "pandit_listing",
            target_id: id,
            meta: { actor_type: "admin", reason: reason || null }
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
            actor: admin,
            action: nextActive ? "pandit_listing_published" : "pandit_listing_unpublished",
            target_type: "pandit_listing",
            target_id: id,
            meta: { actor_type: "admin" }
        });
    } catch (e) {
        failure = errMsg(e);
    }
    revalidateApprovals();
    redirect(failure ? withMsg("err", failure) : withMsg("ok", nextActive ? "Listing published." : "Listing unpublished."));
}

const rupees = (formData: FormData, key: string): number => {
    const raw = text(formData, key);
    if (!raw) return 0;
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0 || n > 1_000_000) throw new Error(`${key} must be an amount in rupees.`);
    return Math.round(n * 100);
};

const list = (formData: FormData, key: string, sep: RegExp, max: number): string[] =>
    text(formData, key)
        .split(sep)
        .map((s) => s.trim().slice(0, 150))
        .filter(Boolean)
        .slice(0, max);

/** Parses the admin listing form. Admin-written listings are approved at once; Publish decides whether they show. */
async function listingFromForm(formData: FormData): Promise<{ id: string; row: Record<string, unknown> }> {
    const id = text(formData, "id");
    if (id && !UUID.test(id)) throw new Error("Invalid listing id.");
    const panditId = text(formData, "pandit_id");
    if (!UUID.test(panditId)) throw new Error("Choose a pandit for this listing.");
    const kind = text(formData, "kind");
    if (kind !== "pandit_puja" && kind !== "online_puja") throw new Error("Choose a valid service type.");
    const title = text(formData, "title").slice(0, 200);
    if (title.length < 2) throw new Error("Title must be at least 2 characters.");
    const sortOrder = Number(text(formData, "sort_order") || "0");
    if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 100000) {
        throw new Error("Sort order must be a whole number from 0 to 100000.");
    }
    const prasad = formData.get("prasad_available") === "on";

    const row: Record<string, unknown> = {
        pandit_id: panditId,
        kind,
        title,
        category: text(formData, "category").slice(0, 60),
        descr: text(formData, "descr").slice(0, 2000),
        city: text(formData, "city").slice(0, 100),
        temple_slug: kind === "online_puja" ? text(formData, "temple_slug").slice(0, 80) : "",
        duration: text(formData, "duration").slice(0, 100),
        price_paise: rupees(formData, "price_rupees"),
        languages: list(formData, "languages", /[,\n]/, 20),
        samagri_included: formData.get("samagri_included") === "on",
        prasad_available: prasad,
        prasad_fee_paise: prasad ? rupees(formData, "prasad_fee_rupees") : 0,
        includes: list(formData, "includes", /\n/, 30),
        excludes: list(formData, "excludes", /\n/, 30),
        cancellation_policy: text(formData, "cancellation_policy").slice(0, 1000),
        sort_order: sortOrder,
        approval_status: "approved",
        rejection_reason: null,
        active: formData.get("publish") === "on"
    };
    return { id, row };
}

export async function saveListingAdmin(formData: FormData) {
    const admin = await requireAdmin();
    let failure = "";
    let done = "";
    let savedId = "";
    let action = "pandit_listing_admin_created";
    let title = "";
    try {
        const { id, row } = await listingFromForm(formData);
        title = String(row.title);
        if (id) {
            await updateRow("pandit_listings", id, row);
            savedId = id;
            action = "pandit_listing_admin_updated";
            done = "Listing updated.";
        } else {
            await insertRow("pandit_listings", row);
            done = "Listing created.";
        }
        await logAudit({
            actor: admin,
            action,
            target_type: "pandit_listing",
            target_id: savedId || null,
            meta: { actor_type: "admin", title, pandit_id: row.pandit_id, active: row.active }
        });
    } catch (e) {
        failure = errMsg(e);
    }
    revalidateApprovals();
    redirect(failure ? withMsg("err", failure) : withMsg("ok", done));
}

export async function deleteListingAdmin(formData: FormData) {
    const admin = await requireAdmin();
    const id = text(formData, "id");
    if (!UUID.test(id)) redirect(withMsg("err", "Invalid listing id."));
    let failure = "";
    try {
        await deleteRow("pandit_listings", id);
        await logAudit({
            actor: admin,
            action: "pandit_listing_admin_deleted",
            target_type: "pandit_listing",
            target_id: id,
            meta: { actor_type: "admin" }
        });
    } catch (e) {
        failure = errMsg(e);
    }
    revalidateApprovals();
    redirect(failure ? withMsg("err", failure) : withMsg("ok", "Listing deleted."));
}
