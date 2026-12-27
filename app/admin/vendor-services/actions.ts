"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";
import { deleteRow, updateRow } from "@/lib/supabase";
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

const list = (formData: FormData, name: string) =>
    text(formData, name).split(",").map((s) => s.trim()).filter(Boolean);

/** Edits a vendor-submitted service's content. Prices, photos and slots stay the vendor's values unless the admin changes them here. */
export async function updateVendorService(formData: FormData) {
    const admin = await requireAdmin("vendors");
    const id = text(formData, "id");
    const back = "/admin/vendor-services";
    if (!UUID.test(id)) redirect(withMsg(back, "err", "Invalid service."));

    const name = text(formData, "name");
    const category = text(formData, "category");
    const priceRaw = text(formData, "price_rupees");
    const price = Math.round(Number(priceRaw) * 100);
    const photo = text(formData, "photo_url");
    const cities = list(formData, "cities");
    const slots = list(formData, "time_slots");
    if (!name || name.length > 200) redirect(withMsg(back, "err", "Service name is required (up to 200 characters)."));
    if (!category || category.length > 60) redirect(withMsg(back, "err", "Category is required (up to 60 characters)."));
    if (!priceRaw || !Number.isFinite(price) || price < 0 || price > 1_000_000_000) redirect(withMsg(back, "err", "Price must be a valid rupee amount."));
    if (photo && (photo.length > 500 || !/^(https?:\/\/|\/)/i.test(photo))) redirect(withMsg(back, "err", "Photo must be an https link or a site path."));
    if (cities.length > 30 || slots.length > 30) redirect(withMsg(back, "err", "Too many cities or time slots."));

    let failure = "";
    try {
        await updateRow(
            "service_catalog",
            id,
            {
                name,
                category,
                price_paise: price,
                descr: text(formData, "descr").slice(0, 3000),
                photo_url: photo || null,
                cities,
                time_slots: slots
            },
            "vendor_id=not.is.null"
        );
        await recordAudit(admin.username, "vendor_service_updated", "service", id);
    } catch (e) {
        failure = e instanceof Error ? e.message.slice(0, 300) : "failed";
    }
    revalidatePath(back);
    revalidatePath("/services");
    redirect(failure ? withMsg(back, "err", failure) : withMsg(back, "ok", "Service saved."));
}

/** Super admin only. The form asks for confirmation. */
export async function deleteVendorService(formData: FormData) {
    const admin = await requireAdmin("vendors");
    const id = text(formData, "id");
    const back = "/admin/vendor-services";
    if (admin.role !== "super") redirect(withMsg(back, "err", "Only a super admin can delete services."));
    if (!UUID.test(id)) redirect(withMsg(back, "err", "Invalid service."));
    let failure = "";
    try {
        await deleteRow("service_catalog", id);
        await recordAudit(admin.username, "vendor_service_deleted", "service", id);
    } catch (e) {
        failure = e instanceof Error ? e.message.slice(0, 300) : "failed";
    }
    revalidatePath(back);
    revalidatePath("/services");
    redirect(failure ? withMsg(back, "err", failure) : withMsg(back, "ok", "Service deleted."));
}
