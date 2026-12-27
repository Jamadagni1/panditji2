"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin as requireAdminArea } from "@/lib/admin-auth";
import { parsePandit } from "@/lib/pandit-registration";
import { photoError, savePanditPhoto } from "@/lib/pandit-photo";
import { deleteRow, insertRow, insertRowReturning, updateRow, upsertRow } from "@/lib/supabase";
import { APPROVAL_STATUSES, readValues, type FormState } from "./values";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BASE = "/admin/pandit-manage";

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "").trim();
const withMsg = (path: string, key: "ok" | "err", msg: string) => `${path}?${key}=${encodeURIComponent(msg)}`;

function failure(e: unknown): string {
    const raw = e instanceof Error ? e.message : "";
    if (/pandit_details/.test(raw) && /does not exist|Could not find|PGRST205|42P01/.test(raw)) {
        return "The pandit_details table is missing. Run supabase/migrations/20261224000000_pandit_details.sql in the Supabase SQL editor, then try again.";
    }
    return (raw || "Operation failed.").slice(0, 300);
}

async function requireAdmin(): Promise<string> {
    const admin = await requireAdminArea("catalogue");
    return admin.username;
}

async function logAudit(entry: Record<string, unknown>) {
    try {
        await insertRow("audit_logs", entry);
    } catch {
        // audit_logs may not be migrated yet; never block an admin save.
    }
}

function revalidatePandits() {
    revalidatePath("/admin", "layout");
    revalidatePath("/pandit-booking");
    revalidatePath("/online-puja");
    revalidateTag("content");
}

type Parsed<T> = { ok: boolean; value?: T; error?: string; field?: string };

/** Admin-only fields. Live is only allowed for approved pandits. */
function parseAdmin(form: FormData): Parsed<{ pandit: Record<string, unknown>; details: Record<string, unknown> }> {
    const fail = (field: string, error: string): Parsed<never> => ({ ok: false, field, error });
    const email = text(form, "email").toLowerCase();
    if (email && (email.length > 200 || !EMAIL.test(email))) return fail("email", "Enter a valid login email, or leave it empty.");

    const status = text(form, "approval_status");
    if (!(APPROVAL_STATUSES as readonly string[]).includes(status)) return fail("approval_status", "Choose a valid approval status.");

    const sortOrder = Number(text(form, "sort_order") || "0");
    if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 100000) {
        return fail("sort_order", "Sort order must be a whole number from 0 to 100000.");
    }

    const approved = status === "approved";
    const reason = text(form, "rejection_reason").slice(0, 500);
    const notes = text(form, "admin_notes").slice(0, 2000);
    return {
        ok: true,
        value: {
            pandit: {
                email: email || null,
                approval_status: status,
                active: approved && form.get("active") === "on",
                rejection_reason: approved ? null : reason || null,
                sort_order: sortOrder,
                rating: text(form, "rating").slice(0, 40)
            },
            details: { admin_notes: notes || null }
        }
    };
}

export async function createPandit(_prev: FormState, formData: FormData): Promise<FormState> {
    const admin = await requireAdmin();
    const values = readValues(formData);

    const parsed = parsePandit(formData, false);
    if (!parsed.ok) return { error: parsed.error, field: parsed.field, values };
    const extra = parseAdmin(formData);
    if (!extra.ok) return { error: extra.error, field: extra.field, values };
    const file = formData.get("photo");
    const badPhoto = photoError(file);
    if (badPhoto) return { error: badPhoto, field: "photo", values };

    let id = "";
    try {
        const photo_url = await savePanditPhoto(file);
        const row = await insertRowReturning<{ id: string }>("pandits", { ...parsed.pandit, ...extra.value.pandit, photo_url });
        if (!row?.id) throw new Error("Pandit was not created.");
        id = row.id;
        try {
            await insertRow("pandit_details", { ...parsed.details, ...extra.value.details, pandit_id: id });
        } catch (e) {
            // Keep the pandit and its details together: undo the profile if the details could not be saved.
            await deleteRow("pandits", id);
            throw e;
        }
    } catch (e) {
        return { error: failure(e), values };
    }

    await logAudit({
        actor: admin,
        action: "pandit_created",
        target_type: "pandit",
        target_id: id,
        meta: { actor_type: "admin", approval_status: extra.value.pandit.approval_status, active: extra.value.pandit.active }
    });
    revalidatePandits();
    redirect(withMsg(`${BASE}/${id}`, "ok", "Pandit added."));
}

export async function updatePandit(_prev: FormState, formData: FormData): Promise<FormState> {
    const admin = await requireAdmin();
    const id = text(formData, "id");
    const values = readValues(formData);
    if (!UUID.test(id)) return { error: "Invalid pandit id.", values };

    const parsed = parsePandit(formData, false);
    if (!parsed.ok) return { error: parsed.error, field: parsed.field, values };
    const extra = parseAdmin(formData);
    if (!extra.ok) return { error: extra.error, field: extra.field, values };
    const file = formData.get("photo");
    const badPhoto = photoError(file);
    if (badPhoto) return { error: badPhoto, field: "photo", values };

    try {
        let photoPatch: Record<string, unknown> = {};
        const url = await savePanditPhoto(file);
        if (url) photoPatch = { photo_url: url };
        else if (formData.get("remove_photo") === "on") photoPatch = { photo_url: null };

        await updateRow("pandits", id, { ...parsed.pandit, ...extra.value.pandit, ...photoPatch });
        await upsertRow("pandit_details", { ...parsed.details, ...extra.value.details, pandit_id: id }, "pandit_id");
    } catch (e) {
        return { error: failure(e), values };
    }

    await logAudit({
        actor: admin,
        action: "pandit_updated",
        target_type: "pandit",
        target_id: id,
        meta: { actor_type: "admin", approval_status: extra.value.pandit.approval_status, active: extra.value.pandit.active }
    });
    revalidatePandits();
    redirect(withMsg(`${BASE}/${id}`, "ok", "Pandit saved."));
}

/** Deletes the profile. Details and service listings cascade; bookings are kept with their links cleared. Login account is kept. */
export async function deletePandit(formData: FormData) {
    const admin = await requireAdmin();
    const id = text(formData, "id");
    if (!UUID.test(id)) redirect(withMsg(BASE, "err", "Invalid pandit id."));
    const path = `${BASE}/${id}`;
    if (formData.get("confirm") !== "on") redirect(withMsg(path, "err", "Tick the confirmation box to delete this pandit."));

    let error = "";
    try {
        await deleteRow("pandits", id);
        await logAudit({ actor: admin, action: "pandit_deleted", target_type: "pandit", target_id: id, meta: { actor_type: "admin" } });
    } catch (e) {
        error = failure(e);
    }
    revalidatePandits();
    redirect(
        error
            ? withMsg(path, "err", error)
            : withMsg(BASE, "ok", "Pandit deleted. Their login account, if any, was not removed.")
    );
}
