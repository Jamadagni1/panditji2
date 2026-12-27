"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/user-session";
import { deleteRow, insertRow, selectRows, updateRow } from "@/lib/supabase";
import { DEFAULT_LANG, isLang, withLang, type Lang } from "@/lib/i18n/config";

const PINCODE = /^[1-9][0-9]{5}$/;
const UUID = /^[0-9a-f-]{36}$/i;
const MAX_ADDRESSES = 10;

const text = (formData: FormData, name: string, max: number) => String(formData.get(name) ?? "").trim().slice(0, max);

/** Asia/Kolkata calendar date (YYYY-MM-DD), the same clock the booking route uses for past-date checks. */
const todayIst = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

const langFrom = (formData: FormData): Lang => {
    const raw = String(formData.get("lang") ?? "");
    return isLang(raw) ? raw : DEFAULT_LANG;
};

/** True when the booking belongs to the caller and is still unconfirmed (status "new"). */
async function isOpenOwnBooking(id: string, userId: string): Promise<boolean> {
    const rows = await selectRows<{ id: string }>("bookings", `id=eq.${id}&user_id=eq.${userId}&status=eq.new&select=id`);
    return rows.length > 0;
}

export async function cancelBooking(formData: FormData) {
    const lang = String(formData.get("lang") ?? "");
    const user = await currentUser();
    if (!user) redirect(withLang(isLang(lang) ? lang : DEFAULT_LANG, "/login"));

    const id = String(formData.get("id") ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(id)) return;
    // Scoped to the caller's own booking that is still unconfirmed.
    await updateRow("bookings", id, { status: "cancelled" }, `user_id=eq.${user.id}&status=eq.new`);
    revalidatePath("/[lang]/account", "page");
}

export async function requestAccountDeletion(formData: FormData) {
    const rawLang = String(formData.get("lang") ?? "");
    const lang = isLang(rawLang) ? rawLang : DEFAULT_LANG;
    const user = await currentUser();
    if (!user) redirect(`${withLang(lang, "/login")}?next=%2Faccount`);

    const reason = String(formData.get("reason") ?? "").trim().slice(0, 1000);
    const accountPath = withLang(lang, "/account");
    let recorded = false;

    try {
        await insertRow("account_deletion_requests", {
            user_id: user.id,
            email: user.email || null,
            phone: user.phone || null,
            reason: reason || "Customer requested account deletion from My Account.",
            status: "pending"
        });
        recorded = true;

        // Best-effort audit trail; do not fail user request if audit_logs is not migrated yet.
        try {
            await insertRow("audit_logs", {
                actor: user.email || user.id,
                action: "account_deletion_requested",
                target_type: "user",
                target_id: user.id,
                meta: { reason: reason || null, lang }
            });
        } catch (auditError) {
            console.error("audit_logs insert skipped", auditError);
        }
    } catch (error) {
        console.error("account_deletion_requests fallback to enquiries", error);
        const safeName = (user.name || user.email || "Customer").trim().slice(0, 100);
        const cleanPhone = (user.phone || "").trim();
        const enquiryRow: Record<string, unknown> = {
            user_id: user.id,
            full_name: safeName,
            email: user.email || null,
            topic: "account_deletion",
            message: reason
                ? `Account deletion request: ${reason}`
                : "Account deletion request submitted from My Account.",
            lang
        };
        if (cleanPhone.length >= 10 && cleanPhone.length <= 16) {
            enquiryRow.phone = cleanPhone;
        }
        try {
            await insertRow("enquiries", enquiryRow);
            recorded = true;
        } catch (fallbackError) {
            console.error("account deletion enquiry fallback failed", fallbackError);
        }
    }

    revalidatePath("/[lang]/account", "page");
    redirect(`${accountPath}?deletion=${recorded ? "requested" : "error"}`);
}

/** Name, city, pincode and language. The phone stays as verified at sign-up. */
export async function updateProfile(formData: FormData) {
    const lang = String(formData.get("lang") ?? "");
    const user = await currentUser();
    if (!user) redirect(withLang(isLang(lang) ? lang : DEFAULT_LANG, "/login"));

    const accountPath = withLang(isLang(lang) ? lang : DEFAULT_LANG, "/account");
    const name = text(formData, "name", 100);
    const city = text(formData, "city", 100);
    const pincode = text(formData, "pincode", 6);
    const preferred = text(formData, "preferred_lang", 2);
    if (!name || (pincode && !PINCODE.test(pincode)) || !isLang(preferred)) redirect(`${accountPath}?profile=error`);

    try {
        await updateRow("profiles", user.id, { full_name: name, city, pincode, preferred_lang: preferred });
    } catch (error) {
        console.error("profile update failed", error);
        redirect(`${accountPath}?profile=error`);
    }
    revalidatePath("/[lang]/account", "page");
    redirect(`${withLang(preferred, "/account")}?profile=saved`);
}

/** Creates or edits one of the caller's saved addresses. An edit is scoped to the caller's own row. */
export async function saveAddress(formData: FormData) {
    const lang = String(formData.get("lang") ?? "");
    const user = await currentUser();
    if (!user) redirect(withLang(isLang(lang) ? lang : DEFAULT_LANG, "/login"));

    const accountPath = withLang(isLang(lang) ? lang : DEFAULT_LANG, "/account");
    const rawId = text(formData, "id", 36);
    const id = UUID.test(rawId) ? rawId : "";
    const row = {
        label: text(formData, "label", 60),
        full_name: text(formData, "full_name", 150),
        phone: text(formData, "phone", 20),
        address: text(formData, "address", 500),
        city: text(formData, "city", 100),
        pincode: text(formData, "pincode", 6)
    };
    if (!row.full_name || row.phone.replace(/\D/g, "").length < 10 || !row.address || !row.city || !PINCODE.test(row.pincode)) {
        redirect(`${accountPath}?address=error#addresses`);
    }

    let limitReached = false;
    try {
        if (id) {
            await updateRow("saved_addresses", id, row, `user_id=eq.${user.id}`);
        } else {
            const existing = await selectRows<{ id: string }>("saved_addresses", `user_id=eq.${user.id}&select=id`);
            limitReached = existing.length >= MAX_ADDRESSES;
            if (!limitReached) await insertRow("saved_addresses", { ...row, user_id: user.id });
        }
    } catch (error) {
        console.error("address save failed", error);
        redirect(`${accountPath}?address=error#addresses`);
    }
    if (limitReached) redirect(`${accountPath}?address=limit#addresses`);
    revalidatePath("/[lang]/account", "page");
    redirect(`${accountPath}?address=saved#addresses`);
}

/** Deletes one of the caller's saved addresses. Ownership is checked before the delete. */
export async function deleteAddress(formData: FormData) {
    const user = await currentUser();
    if (!user) return;
    const id = text(formData, "id", 36);
    if (!UUID.test(id)) return;
    const owned = await selectRows<{ id: string }>("saved_addresses", `id=eq.${id}&user_id=eq.${user.id}&select=id`);
    if (owned.length) await deleteRow("saved_addresses", id);
    revalidatePath("/[lang]/account", "page");
}

/** Asks the team for a new date and time. Stored as a pending request; the booking itself changes only after the team confirms. */
export async function requestReschedule(formData: FormData) {
    const lang = langFrom(formData);
    const user = await currentUser();
    if (!user) redirect(withLang(lang, "/login"));

    const accountPath = withLang(lang, "/account");
    const id = String(formData.get("id") ?? "");
    const date = String(formData.get("pooja_date") ?? "");
    const slot = text(formData, "time_slot", 60);
    const note = text(formData, "note", 500);
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(`${date}T00:00:00Z`)) && date >= todayIst();
    if (!UUID.test(id) || !validDate) redirect(`${accountPath}?change=error`);

    let recorded = false;
    if (await isOpenOwnBooking(id, user.id)) {
        try {
            await insertRow("booking_change_requests", {
                booking_id: id,
                user_id: user.id,
                kind: "reschedule",
                requested_date: date,
                requested_time_slot: slot || null,
                note: note || null,
                status: "pending"
            });
            recorded = true;
        } catch (error) {
            console.error("reschedule request failed", error);
        }
    }
    revalidatePath("/[lang]/account", "page");
    redirect(`${accountPath}?change=${recorded ? "requested" : "error"}`);
}

/** Edits the address and notes of the caller's own booking, only while it is still unconfirmed. */
export async function updateBookingDetails(formData: FormData) {
    const lang = langFrom(formData);
    const user = await currentUser();
    if (!user) redirect(withLang(lang, "/login"));

    const accountPath = withLang(lang, "/account");
    const id = String(formData.get("id") ?? "");
    const address = text(formData, "address", 500);
    const notes = text(formData, "special_instructions", 1000);
    if (!UUID.test(id) || !address) redirect(`${accountPath}?change=error`);

    try {
        await updateRow("bookings", id, { address, special_instructions: notes || null }, `user_id=eq.${user.id}&status=eq.new`);
    } catch (error) {
        console.error("booking details update failed", error);
        redirect(`${accountPath}?change=error`);
    }
    revalidatePath("/[lang]/account", "page");
    redirect(`${accountPath}?change=saved`);
}
