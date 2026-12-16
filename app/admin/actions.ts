"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { ADMIN_COOKIE, SESSION_MAX_AGE, isAdmin, newSessionToken, passwordMatches } from "@/lib/admin-auth";
import { deleteRow, updateRow } from "@/lib/supabase";

export const STATUSES = ["new", "confirmed", "done", "cancelled"] as const;
const UUID = /^[0-9a-f-]{36}$/i;

async function requireAdmin() {
    if (!(await isAdmin())) redirect("/admin");
}

export async function login(formData: FormData) {
    const password = String(formData.get("password") ?? "");
    if (!passwordMatches(password)) redirect("/admin?error=1");
    (await cookies()).set(ADMIN_COOKIE, newSessionToken(), {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/admin",
        maxAge: SESSION_MAX_AGE
    });
    redirect("/admin");
}

export async function logout() {
    (await cookies()).delete({ name: ADMIN_COOKIE, path: "/admin" });
    redirect("/admin");
}

export async function updateBooking(formData: FormData) {
    await requireAdmin();
    const id = String(formData.get("id") ?? "");
    const status = String(formData.get("status") ?? "");
    const notes = String(formData.get("notes") ?? "").slice(0, 2000);
    if (!UUID.test(id) || !(STATUSES as readonly string[]).includes(status)) return;
    await updateRow("bookings", id, { status, notes: notes || null });
    revalidatePath("/admin");
}

export async function deleteBooking(formData: FormData) {
    await requireAdmin();
    const id = String(formData.get("id") ?? "");
    if (!UUID.test(id)) return;
    await deleteRow("bookings", id);
    revalidatePath("/admin");
}
