"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";
import { deleteRow, insertRow, updateRow } from "@/lib/supabase";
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

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}$/;

/** Profile fields an admin may add or edit. Status, KYC and bank details stay with the review actions. */
function vendorProfile(formData: FormData) {
    const name = text(formData, "name");
    const phone = text(formData, "phone");
    const email = text(formData, "email");
    const category = text(formData, "category");
    const experience = text(formData, "experience_years");
    if (!name || name.length > 150) throw new Error("Name is required (up to 150 characters).");
    if (!/^\+?[\d\s-]{10,20}$/.test(phone)) throw new Error("Phone must be 10 to 20 digits.");
    if (email && (email.length > 200 || !EMAIL.test(email))) throw new Error("Email is not valid.");
    if (!category || category.length > 80) throw new Error("Category is required (up to 80 characters).");
    const years = experience === "" ? null : Number(experience);
    if (years !== null && (!Number.isInteger(years) || years < 0 || years > 80)) throw new Error("Experience must be a whole number from 0 to 80.");
    const languages = text(formData, "languages").split(",").map((s) => s.trim()).filter(Boolean);
    if (languages.length > 20 || languages.some((l) => l.length > 40)) throw new Error("Too many or too long languages.");
    const profile = {
        name,
        phone,
        email: email || null,
        category,
        experience_years: years,
        languages,
        city: text(formData, "city").slice(0, 100),
        pincode: text(formData, "pincode").slice(0, 12),
        address: text(formData, "address").slice(0, 500),
        service_area: text(formData, "service_area").slice(0, 300),
        bio: text(formData, "bio").slice(0, 2000)
    };
    return profile;
}

export async function saveVendorProfile(formData: FormData) {
    const admin = await requireAdmin("vendors");
    const id = text(formData, "id");
    const back = "/admin/vendors";
    let failure = "";
    try {
        const profile = vendorProfile(formData);
        if (id) {
            if (!UUID.test(id)) throw new Error("Invalid vendor ID.");
            await updateRow("vendors", id, profile);
            await recordAudit(admin.username, "vendor_updated", "vendor", id);
        } else {
            await insertRow("vendors", { ...profile, status: "pending", active: false });
            await recordAudit(admin.username, "vendor_created", "vendor", "new", { name: profile.name });
        }
    } catch (e) {
        failure = message(e);
    }
    revalidatePath(back);
    redirect(failure ? withMsg(back, "err", failure) : withMsg(back, "ok", id ? "Vendor saved." : "Vendor added. Approve it to make it live."));
}

/** Deleting a vendor also removes its services (cascade). Super admin only; the form asks for confirmation. */
export async function deleteVendor(formData: FormData) {
    const admin = await requireAdmin("vendors");
    const back = "/admin/vendors";
    if (admin.role !== "super") redirect(withMsg(back, "err", "Only a super admin can delete vendors."));
    const id = text(formData, "id");
    if (!UUID.test(id)) redirect(withMsg(back, "err", "Invalid vendor ID."));
    let failure = "";
    try {
        await deleteRow("vendors", id);
        await recordAudit(admin.username, "vendor_deleted", "vendor", id);
    } catch (e) {
        failure = message(e);
    }
    revalidatePath(back);
    revalidatePath("/admin");
    redirect(failure ? withMsg(back, "err", failure) : withMsg(back, "ok", "Vendor deleted."));
}
