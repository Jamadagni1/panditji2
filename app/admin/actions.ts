"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath, revalidateTag } from "next/cache";
import { ADMIN_COOKIE, SESSION_MAX_AGE, newSessionToken, normalizeUser, passwordLoginMatches, requireAdmin } from "@/lib/admin-auth";
import { deleteRow, insertRow, selectRows, storage, updateRow, upsertRow } from "@/lib/supabase";
import { resourceArea, resourceByKey, resourceDeletable, type Field, type Resource } from "@/lib/admin-resources";
import { notify } from "@/lib/notify";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { ASTROLOGERS } from "@/lib/astrology-data";
import { SHASTRA_BOOKS } from "@/lib/books-data";
import { PANDITS, PUJA_CARDS, SANSKAARS } from "@/components/home/data";
import { CONFIG_FIELDS } from "@/lib/site-config-defaults";
import { baseTexts } from "@/lib/admin-texts";
import { isLang } from "@/lib/i18n/config";
import { STATUSES } from "./statuses";
import { recordAudit } from "./audit";

const UUID = /^[0-9a-f-]{36}$/i;
const TEXT_PK = /^[\w./:-]{1,200}$/;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"];
const MAX_UPLOAD = 4 * 1024 * 1024; // Vercel rejects request bodies over 4.5 MB

/** Drops the cached public content so the site shows the admin's edit right away. */
function touch() {
    revalidateTag("content");
    revalidatePath("/", "layout");
}

const text = (formData: FormData, name: string) => String(formData.get(name) ?? "");
const withMsg = (path: string, key: "ok" | "err", msg: string) => `${path}${path.includes("?") ? "&" : "?"}${key}=${encodeURIComponent(msg)}`;
const message = (e: unknown) => (e instanceof Error ? e.message : "failed").slice(0, 300);

// ---------- login: id + password (admin_users table) ----------

async function recordLogin(actor: string, success: boolean, ip: string) {
    try {
        await insertRow("login_events", { actor: actor.slice(0, 200), kind: "admin", success, ip: ip.slice(0, 64) });
    } catch (error) {
        console.error("admin login event failed", error);
    }
}

export async function loginPassword(formData: FormData) {
    const user = normalizeUser(text(formData, "user")).slice(0, 100);
    const ip = clientIp(await headers());
    if (!rateLimit(`admin-login-ip:${ip}`, 30, LOGIN_WINDOW_MS) || !rateLimit(`admin-login:${ip}:${user}`, 5, LOGIN_WINDOW_MS)) {
        redirect("/admin?err=" + encodeURIComponent("Too many sign-in attempts. Wait 15 minutes and try again."));
    }
    await new Promise((r) => setTimeout(r, 600)); // slows down guessing
    const ok = await passwordLoginMatches(user, text(formData, "password"));
    if (ok === "setup") redirect("/admin?err=" + encodeURIComponent("Login table missing or unreachable: run the admin_users SQL in Supabase and check SUPABASE_URL / SUPABASE_SECRET_KEY on the server."));
    await recordLogin(user, ok === true, ip);
    if (!ok) redirect("/admin?err=" + encodeURIComponent("Wrong id or password."));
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

const TRACKING_STAGES = ["requested", "payment_confirmed", "provider_assigned", "accepted", "scheduled", "completed", "cancelled"] as const;

const STAGE_NOTE: Record<(typeof TRACKING_STAGES)[number], string> = {
    requested: "We have received your booking request.",
    payment_confirmed: "Your payment is confirmed.",
    provider_assigned: "A pandit or provider has been assigned to your booking.",
    accepted: "Your booking has been accepted.",
    scheduled: "Your service is scheduled.",
    completed: "Your service is complete. Thank you for choosing Panditji Seva.",
    cancelled: "Your booking is cancelled. Any refund follows our refund policy."
};

export async function updateBooking(formData: FormData) {
    const admin = await requireAdmin("bookings");
    const id = text(formData, "id");
    const status = text(formData, "status");
    const stage = text(formData, "tracking_stage").trim();
    const notes = text(formData, "notes").slice(0, 2000);
    const panditIdRaw = text(formData, "pandit_id").trim();
    const amountRaw = text(formData, "amount_rupees").trim();
    const back = "/admin/bookings";
    if (!UUID.test(id) || !(STATUSES as readonly string[]).includes(status) || !(TRACKING_STAGES as readonly string[]).includes(stage)) {
        redirect(withMsg(back, "err", "Invalid booking update."));
    }
    const patch: Record<string, unknown> = {
        status,
        tracking_stage: stage,
        notes: notes || null,
        pandit_id: UUID.test(panditIdRaw) ? panditIdRaw : null
    };
    const vendorIdRaw = text(formData, "vendor_id").trim();
    patch.vendor_id = UUID.test(vendorIdRaw) ? vendorIdRaw : null;
    if (amountRaw) {
        const rupees = Number(amountRaw);
        if (!Number.isFinite(rupees) || rupees < 0 || rupees > 10_000_000) {
            redirect(withMsg(back, "err", "Amount must be between 0 and 1,00,00,000 rupees."));
        }
        // An amount the admin sets is the verified price.
        patch.amount_paise = Math.round(rupees * 100);
        patch.price_verified = true;
    }

    const [before] = await selectRows<{ status: string; tracking_stage: string | null; phone: string; pooja_type: string }>(
        "bookings",
        `select=status,tracking_stage,phone,pooja_type&id=eq.${id}&limit=1`
    );
    if (!before) redirect(withMsg(back, "err", "Booking not found."));
    await updateRow("bookings", id, patch);

    if (before.status !== status || before.tracking_stage !== stage) {
        await notify({
            phone: before.phone,
            subject: "Panditji Seva booking update",
            message: `Your booking for ${before.pooja_type} is now ${status}. ${STAGE_NOTE[stage as (typeof TRACKING_STAGES)[number]]}`
        });
    }
    await recordAudit(admin.username, "booking_updated", "booking", id, {
        status,
        tracking_stage: stage,
        ...(patch.amount_paise !== undefined ? { amount_paise: patch.amount_paise } : {})
    });
    revalidatePath(back);
    redirect(withMsg(back, "ok", "Booking saved."));
}

export async function deleteBooking(formData: FormData) {
    const admin = await requireAdmin("bookings");
    const id = text(formData, "id");
    if (admin.role !== "super") redirect(withMsg("/admin/bookings", "err", "Only a super admin can delete bookings."));
    if (!UUID.test(id)) redirect(withMsg("/admin/bookings", "err", "Invalid booking."));
    await deleteRow("bookings", id);
    await recordAudit(admin.username, "booking_deleted", "booking", id);
    revalidatePath("/admin/bookings");
    redirect(withMsg("/admin/bookings", "ok", "Booking deleted."));
}

// ---------- generic content ----------

function parseField(f: Field, formData: FormData): unknown {
    const raw = text(formData, f.name).trim();
    if (f.type === "bool") return formData.get(f.name) !== null;
    if (!raw) {
        if (f.required) throw new Error(`${f.label} is required.`);
        if (f.name === "temple_id") return null;
        return f.type === "list" ? [] : f.type === "textarea" || f.type === "text" ? "" : null;
    }
    if (f.name === "temple_id" && !UUID.test(raw)) throw new Error(`${f.label} must be a valid UUID.`);
    if (f.max && raw.length > f.max) throw new Error(`${f.label} is longer than ${f.max} characters.`);
    switch (f.type) {
        case "number": {
            const n = Number(raw);
            const allowDecimal = f.name === "percent" || f.name === "rating";
            if (!Number.isFinite(n) || (!allowDecimal && !Number.isInteger(n))) {
                throw new Error(allowDecimal ? `${f.label} must be a valid number.` : `${f.label} must be a whole number.`);
            }
            if (f.name === "percent" && (n < 0 || n > 100)) {
                throw new Error(`${f.label} must be between 0 and 100.`);
            }
            if (f.name === "rating" && (n < 0 || n > 5)) {
                throw new Error(`${f.label} must be between 0 and 5.`);
            }
            return n;
        }
        case "select":
            if (!f.options?.includes(raw)) throw new Error(`${f.label} has an invalid choice.`);
            return raw;
        case "date":
            if (!/^\d{4}-\d{2}-\d{2}$/.test(raw) || Number.isNaN(Date.parse(raw))) throw new Error(`${f.label} must be a date like 2026-12-31.`);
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

const validPk = (r: Resource, id: string) => (r.pk && r.pk !== "id" ? TEXT_PK.test(id) : UUID.test(id));

export async function saveRow(formData: FormData) {
    const r = load(formData);
    const admin = await requireAdmin(resourceArea(r));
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
        } else if (r.pk && r.pk !== "id") {
            await upsertRow(r.table, row, r.pk);
        } else {
            if (r.sortable) {
                const last = await selectRows<{ sort_order: number }>(r.table, "select=sort_order&order=sort_order.desc&limit=1");
                row.sort_order = (last[0]?.sort_order ?? -1) + 1;
            }
            await insertRow(r.table, row);
        }
        await recordAudit(admin.username, id ? `${r.key}_updated` : `${r.key}_created`, r.table, id || "new");
    } catch (e) {
        failure = message(e);
    }
    revalidatePath(path);
    touch();
    redirect(failure ? withMsg(path, "err", failure) : withMsg(path, "ok", id ? "Saved." : "Added."));
}

export async function removeRow(formData: FormData) {
    const r = load(formData);
    const admin = await requireAdmin(resourceArea(r));
    const path = `/admin/${r.key}`;
    if (!resourceDeletable(r)) redirect(withMsg(path, "err", "This record cannot be deleted."));
    const id = text(formData, "id");
    if (!validPk(r, id)) redirect(withMsg(path, "err", "Bad id."));
    let failure = "";
    try {
        await deleteRow(r.table, id, r.pk);
        await recordAudit(admin.username, `${r.key}_deleted`, r.table, id);
    } catch (e) {
        failure = message(e);
    }
    revalidatePath(path);
    touch();
    redirect(failure ? withMsg(path, "err", failure) : withMsg(path, "ok", "Deleted."));
}

/** Swaps a row with its neighbour, then renumbers sort_order so ties cannot stick. */
export async function moveRow(formData: FormData) {
    const r = load(formData);
    await requireAdmin(resourceArea(r));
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
    touch();
    redirect(`/admin/${r.key}`);
}

/** Copies the built-in (hard-coded) items into an empty table so they can be edited. */
export async function seedResource(formData: FormData) {
    const r = load(formData);
    await requireAdmin(resourceArea(r));
    let rows: Record<string, unknown>[] = [];
    if (r.key === "astrologers") rows = ASTROLOGERS.map((a, n) => ({ slug: a.id, cat: a.cat, avatar: a.avatar, name: a.name, role: a.role, exp: a.exp, fee: a.fee, sort_order: n }));
    else if (r.key === "books") rows = SHASTRA_BOOKS.map((b, n) => ({ slug: b.id, cat: b.cat, cat_label: b.catLabel, icon: b.icon, title: b.title, descr: b.desc, structure: b.structure, sample: b.sample, sort_order: n }));
    else if (r.key === "pandits") rows = PANDITS.map((p, n) => ({ name: p.name, bio: p.desc, avatar: p.avatar, rating: p.rating, sort_order: n }));
    else if (r.key === "puja-cards") rows = PUJA_CARDS.map((c, n) => ({ tag: c.tag, name: c.name, descr: c.desc, sort_order: n }));
    else if (r.key === "sanskaars") rows = SANSKAARS.map((c, n) => ({ name: c.name, descr: c.desc, sort_order: n }));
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
    touch();
    redirect(withMsg(`/admin/${r.key}`, "ok", result));
}

// ---------- media ----------

export async function uploadMedia(formData: FormData) {
    await requireAdmin("content");
    const file = formData.get("file");
    let failure = "";
    if (!(file instanceof File) || !file.size) failure = "Choose an image.";
    else if (!IMAGE_TYPES.includes(file.type)) failure = "Only png, jpg, webp, gif, avif.";
    else if (file.size > MAX_UPLOAD) failure = "Max 4 MB.";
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
    await requireAdmin("content");
    const name = text(formData, "name");
    if (/^[\w.-]{1,150}$/.test(name)) await storage(`object/media/${encodeURIComponent(name)}`, { method: "DELETE" });
    revalidatePath("/admin/media");
    redirect(withMsg("/admin/media", "ok", "Deleted."));
}

// ---------- site info + texts ----------

const CONFIG_CHECK = {
    tel: /^\+?\d{6,15}$/,
    digits: /^\d{8,15}$/,
    email: /^[^\s@]{1,64}@[^\s@]{1,255}$/,
    link: /^(https?:\/\/\S{1,290}|#|\/[\w./-]{0,290})$/,
    short: /^.{1,40}$/
} as const;

export async function saveSiteConfig(formData: FormData) {
    await requireAdmin("content");
    let failure = "";
    try {
        const value: Record<string, string> = {};
        for (const f of CONFIG_FIELDS) {
            const v = text(formData, f.name).trim();
            if (!v) continue; // empty = built-in default
            if (!CONFIG_CHECK[f.kind].test(v)) throw new Error(`${f.label} is not valid.`);
            value[f.name] = v;
        }
        await upsertRow("site_settings", { key: "site_config", value }, "key");
    } catch (e) {
        failure = message(e);
    }
    touch();
    redirect(failure ? withMsg("/admin/site", "err", failure) : withMsg("/admin/site", "ok", "Saved. The site updates within a minute."));
}

/** Saves the texts shown on one page of the text editor. Blank or unchanged = back to the built-in text. */
export async function saveTexts(formData: FormData) {
    await requireAdmin("content");
    const lang = text(formData, "lang");
    const back = text(formData, "back");
    const to = /^\/admin\/texts\?[\w=&%.+-]*$/.test(back) ? back : `/admin/texts?lang=${lang}`;
    if (!isLang(lang)) redirect("/admin/texts");
    let failure = "";
    try {
        const base = await baseTexts(lang);
        const rows = await selectRows<{ value: Record<string, Record<string, string>> }>("site_settings", "select=value&key=eq.text_overrides");
        const all = rows[0]?.value ?? {};
        const mine = { ...(all[lang] ?? {}) };
        const count = Math.min(Number(text(formData, "n")) || 0, 200);
        for (let i = 0; i < count; i++) {
            const key = text(formData, `k${i}`);
            if (!(key in base)) continue;
            const value = text(formData, `v${i}`).replace(/\r\n/g, "\n").trim();
            if (value.length > 2000) throw new Error("A text is longer than 2000 characters.");
            if (!value || value === base[key]) delete mine[key];
            else mine[key] = value;
        }
        await upsertRow("site_settings", { key: "text_overrides", value: { ...all, [lang]: mine } }, "key");
    } catch (e) {
        failure = message(e);
    }
    touch();
    redirect(withMsg(to, failure ? "err" : "ok", failure || "Saved. The site updates within a minute."));
}
