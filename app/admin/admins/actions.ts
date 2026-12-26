"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ADMIN_ROLES, hashAdminPassword, normalizeUser, requireAdmin, type AdminRole } from "@/lib/admin-auth";
import { deleteRow, insertRow, updateRow } from "@/lib/supabase";
import { recordAudit } from "../audit";

const back = "/admin/admins";
const text = (formData: FormData, name: string) => String(formData.get(name) ?? "").trim();
const withMsg = (path: string, key: "ok" | "err", msg: string) => `${path}${path.includes("?") ? "&" : "?"}${key}=${encodeURIComponent(msg)}`;
const message = (e: unknown) => (e instanceof Error ? e.message : "failed").slice(0, 300);
const isRole = (value: string): value is AdminRole => (ADMIN_ROLES as readonly string[]).includes(value);

/** Super admins only (the "admins" area). */
export async function createAdminUser(formData: FormData) {
    const admin = await requireAdmin("admins");
    const username = normalizeUser(text(formData, "username"));
    const password = String(formData.get("password") ?? "");
    const role = text(formData, "role");
    if (!/^[a-z0-9][a-z0-9._@-]{2,99}$/.test(username)) redirect(withMsg(back, "err", "Id must be 3-100 characters: letters, digits, dot, dash, underscore or @."));
    if (password.length < 12 || password.length > 200) redirect(withMsg(back, "err", "Password must be 12 to 200 characters."));
    if (!isRole(role)) redirect(withMsg(back, "err", "Choose a valid role."));

    let failure = "";
    try {
        await insertRow("admin_users", { username, password_hash: hashAdminPassword(password), role });
    } catch (e) {
        failure = message(e);
    }
    if (failure) redirect(withMsg(back, "err", /duplicate|unique|23505/i.test(failure) ? "That id already exists." : failure));
    await recordAudit(admin.username, "admin_user_created", "admin_user", username, { role });
    revalidatePath(back);
    redirect(withMsg(back, "ok", `Created ${username} as ${role}.`));
}

export async function changeAdminRole(formData: FormData) {
    const admin = await requireAdmin("admins");
    const username = normalizeUser(text(formData, "username"));
    const role = text(formData, "role");
    if (username === admin.username) redirect(withMsg(back, "err", "You cannot change your own role."));
    if (!isRole(role)) redirect(withMsg(back, "err", "Choose a valid role."));
    await updateRow("admin_users", username, { role }, "", "username");
    await recordAudit(admin.username, "admin_role_changed", "admin_user", username, { role });
    revalidatePath(back);
    redirect(withMsg(back, "ok", `${username} is now ${role}.`));
}

export async function deleteAdminUser(formData: FormData) {
    const admin = await requireAdmin("admins");
    const username = normalizeUser(text(formData, "username"));
    if (username === admin.username) redirect(withMsg(back, "err", "You cannot delete your own account."));
    await deleteRow("admin_users", username, "username");
    await recordAudit(admin.username, "admin_user_deleted", "admin_user", username);
    revalidatePath(back);
    redirect(withMsg(back, "ok", `Deleted ${username}.`));
}
