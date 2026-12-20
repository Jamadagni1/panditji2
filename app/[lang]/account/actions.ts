"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/user-session";
import { insertRow, updateRow } from "@/lib/supabase";
import { DEFAULT_LANG, isLang, withLang } from "@/lib/i18n/config";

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
