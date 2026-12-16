"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/user-session";
import { updateRow } from "@/lib/supabase";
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
