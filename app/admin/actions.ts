"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { ADMIN_COOKIE, SESSION_MAX_AGE, adminEmail, isAllowedEmail, newSessionToken, normalizeEmail, passwordLoginMatches } from "@/lib/admin-auth";
import { AuthError, sendOtp, verifyOtp } from "@/lib/gotrue";
import { deleteRow, insertRow, selectRows, storage, updateRow, upsertRow } from "@/lib/supabase";
import { resourceByKey, type Field, type Resource } from "@/lib/admin-resources";
import { ASTROLOGERS } from "@/lib/astrology-data";
import { SHASTRA_BOOKS } from "@/lib/books-data";
import { PANDITS } from "@/components/home/data";
import { STATUSES } from "./statuses";

const UUID = /^[0-9a-f-]{36}$/i;
const KEY = /^[\w.:-]{1,100}$/;
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}$/;
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"];
const MAX_UPLOAD = 5 * 1024 * 1024;

async function requireAdmin() {
    if (!(await adminEmail())) redirect("/admin");
}

const text = (formData: FormData, name: string) => String(formData.get(name) ?? "");
const withMsg = (path: string, key: "ok" | "err", msg: string) => `${path}${path.includes("?") ? "&" : "?"}${key}=${encodeURIComponent(msg)}`;
const message = (e: unknown) => (e instanceof Error ? e.message : "failed").slice(0, 300);

// ---------- login: email only, one-time code ----------

export async function requestCode(formData: FormData) {
    const email = normalizeEmail(text(formData, "email"));
    if (!EMAIL.test(email)) redirect("/admin?err=" + encodeURIComponent("Enter a valid email."));
    // Same answer for allowed and unknown emails, so the list of admins is not exposed.
    if (isAllowedEmail(email)) {
        try {
            await sendOtp(email);
        } catch (e) {
            redirect("/admin?err=" + encodeURIComponent(e instanceof AuthError ? e.message : "Could not send the code."));
        }
    }
    redirect(`/admin?email=${encodeURIComponent(email)}`);
}

export async function verifyCode(formData: FormData) {
    const email = normalizeEmail(text(formData, "email"));
    const code = text(formData, "code").replace(/\s/g, "");
    const back = `/admin?email=${encodeURIComponent(email)}&err=`;
    if (!isAllowedEmail(email) || !/^\d{4,10}$/.test(code)) redirect(back + encodeURIComponent("Wrong or expired code."));
    let verified = "";
    try {
        const session = await verifyOtp(email, code);
        verified = normalizeEmail(session.user.email ?? "");
    } catch {
        redirect(back + encodeURIComponent("Wrong or expired code."));
    }
    if (verified !== email) redirect(back + encodeURIComponent("Wrong or expired code."));
    (await cookies()).set(ADMIN_COOKIE, newSessionToken(email), {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/admin",
        maxAge: SESSION_MAX_AGE
    });
    redirect("/admin");
}

export async function loginPassword(formData: FormData) {
    const user = text(formData, "user");
    await new Promise((r) => setTimeout(r, 600)); // slows down guessing
    if (!passwordLoginMatches(user, text(formData, "password"))) redirect("/admin?err=" + encodeURIComponent("Wrong id or password."));
    (await cookies()).set(ADMIN_COOKIE, newSessionToken(user), {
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

// ---------- bookings ----------

export async function updateBooking(formData: FormData) {
    await requireAdmin();
    const id = text(formData, "id");
    const status = text(formData, "status");
    const notes = text(formData, "notes").slice(0, 2000);
    if (!UUID.test(id) || !(STATUSES as readonly string[]).includes(status)) return;
    await updateRow("bookings", id, { status, notes: notes || null });
    revalidatePath("/admin/bookings");
}

export async function deleteBooking(formData: FormData) {
    await requireAdmin();
    const id = text(formData, "id");
    if (!UUID.test(id)) return;
    await deleteRow("bookings", id);
    revalidatePath("/admin/bookings");
}

// ---------- generic content ----------

function parseField(f: Field, formData: FormData): unknown {
    const raw = text(formData, f.name).trim();
    if (f.type === "bool") return formData.get(f.name) !== null;
    if (!raw) {
        if (f.required) throw new Error(`${f.label} is required.`);
        return f.type === "list" ? [] : f.type === "textarea" || f.type === "text" ? "" : null;
    }
    if (f.max && raw.length > f.max) throw new Error(`${f.label} is longer than ${f.max} characters.`);
    switch (f.type) {
        case "number": {
            const n = Number(raw);
            if (!Number.isInteger(n)) throw new Error(`${f.label} must be a whole number.`);
            return n;
        }
        case "select":
            if (!f.options?.includes(raw)) throw new Error(`${f.label} has an invalid choice.`);
            return raw;
        case "list": {
            const items = raw.split(",").map((s) => s.trim()).filter(Boolean);
            if (items.length > 30 || items.some((s) => s.length > 100)) throw new Error(`${f.label} has too many or too long items.`);
            return items;
        }
        case "json":
            try {
                return JSON.parse(raw);
            } catch {
                throw new Error(`${f.label} is not valid JSON.`);
            }
        default:
            return raw;
    }
}

function load(formData: FormData): Resource {
    const resource = resourceByKey(text(formData, "resource"));
    if (!resource) redirect("/admin");
    return resource;
}

const validPk = (r: Resource, id: string) => (r.pk === "key" ? KEY.test(id) : UUID.test(id));

export async function saveRow(formData: FormData) {
    await requireAdmin();
    const r = load(formData);
    const path = `/admin/${r.key}`;
    const id = text(formData, "id");
    let failure = "";
    try {
        const row: Record<string, unknown> = {};
        for (const f of r.fields) {
            // The key of a settings row is its identity: only set it on create.
            if (id && f.name === r.pk) continue;
            row[f.name] = parseField(f, formData);
        }
        if (id) {
            if (!validPk(r, id)) throw new Error("Bad id.");
            await updateRow(r.table, id, row, "", r.pk);
        } else if (r.noCreate) {
            throw new Error("Cannot add here.");
        } else if (r.pk === "key") {
            await upsertRow(r.table, row, "key");
        } else {
            if (r.sortable) {
                const last = await selectRows<{ sort_order: number }>(r.table, "select=sort_order&order=sort_order.desc&limit=1");
                row.sort_order = (last[0]?.sort_order ?? -1) + 1;
            }
            await insertRow(r.table, row);
        }
    } catch (e) {
        failure = message(e);
    }
    revalidatePath(path);
    redirect(failure ? withMsg(path, "err", failure) : withMsg(path, "ok", id ? "Saved." : "Added."));
}

export async function removeRow(formData: FormData) {
    await requireAdmin();
    const r = load(formData);
    const id = text(formData, "id");
    if (validPk(r, id)) await deleteRow(r.table, id, r.pk);
    revalidatePath(`/admin/${r.key}`);
    redirect(withMsg(`/admin/${r.key}`, "ok", "Deleted."));
}

/** Swaps a row with its neighbour, then renumbers sort_order so ties cannot stick. */
export async function moveRow(formData: FormData) {
    await requireAdmin();
    const r = load(formData);
    const id = text(formData, "id");
    const dir = text(formData, "dir") === "up" ? -1 : 1;
    if (r.sortable && UUID.test(id)) {
        const rows = await selectRows<{ id: string; sort_order: number }>(r.table, `select=id,sort_order&order=${r.order}&limit=1000`);
        const i = rows.findIndex((x) => x.id === id);
        const j = i + dir;
        if (i >= 0 && j >= 0 && j < rows.length) {
            [rows[i], rows[j]] = [rows[j], rows[i]];
            await Promise.all(rows.map((x, n) => (x.sort_order === n ? null : updateRow(r.table, x.id, { sort_order: n }))));
        }
    }
    revalidatePath(`/admin/${r.key}`);
    redirect(`/admin/${r.key}`);
}

/** Copies the built-in (hard-coded) items into an empty table so they can be edited. */
export async function seedResource(formData: FormData) {
    await requireAdmin();
    const r = load(formData);
    let rows: Record<string, unknown>[] = [];
    if (r.key === "astrologers") rows = ASTROLOGERS.map((a, n) => ({ slug: a.id, cat: a.cat, avatar: a.avatar, name: a.name, role: a.role, exp: a.exp, fee: a.fee, sort_order: n }));
    else if (r.key === "books") rows = SHASTRA_BOOKS.map((b, n) => ({ slug: b.id, cat: b.cat, cat_label: b.catLabel, icon: b.icon, title: b.title, descr: b.desc, structure: b.structure, sample: b.sample, sort_order: n }));
    else if (r.key === "pandits") rows = PANDITS.map((p, n) => ({ name: p.name, bio: p.desc, sort_order: n }));
    let result = "Nothing to import.";
    try {
        if (rows.length && (await selectRows(r.table, "select=id&limit=1")).length === 0) {
            await insertRow(r.table, rows);
            result = `Imported ${rows.length} items.`;
        } else if (rows.length) result = "Already has items.";
    } catch (e) {
        redirect(withMsg(`/admin/${r.key}`, "err", message(e)));
    }
    revalidatePath(`/admin/${r.key}`);
    redirect(withMsg(`/admin/${r.key}`, "ok", result));
}

// ---------- media ----------

export async function uploadMedia(formData: FormData) {
    await requireAdmin();
    const file = formData.get("file");
    let failure = "";
    if (!(file instanceof File) || !file.size) failure = "Choose an image.";
    else if (!IMAGE_TYPES.includes(file.type)) failure = "Only png, jpg, webp, gif, avif.";
    else if (file.size > MAX_UPLOAD) failure = "Max 5 MB.";
    else {
        const base = file.name.replace(/\.[^.]+$/, "").replace(/[^\w-]+/g, "-").slice(0, 60) || "image";
        const ext = file.type.split("/")[1];
        try {
            await storage(`object/media/${Date.now()}-${base}.${ext}`, { method: "POST", body: file, contentType: file.type });
        } catch (e) {
            failure = message(e);
        }
    }
    revalidatePath("/admin/media");
    redirect(failure ? withMsg("/admin/media", "err", failure) : withMsg("/admin/media", "ok", "Uploaded."));
}

export async function deleteMedia(formData: FormData) {
    await requireAdmin();
    const name = text(formData, "name");
    if (/^[\w.-]{1,150}$/.test(name)) await storage(`object/media/${encodeURIComponent(name)}`, { method: "DELETE" });
    revalidatePath("/admin/media");
    redirect(withMsg("/admin/media", "ok", "Deleted."));
}
