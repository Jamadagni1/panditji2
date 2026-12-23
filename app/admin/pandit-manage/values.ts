/** Plain, client-safe types and helpers shared by the admin pandit actions and the pandit form. */
import { SECTIONS, type Field } from "@/lib/pandit-registration";

export type FormValues = Record<string, string | string[] | boolean>;
export type FormState = { error?: string; field?: string; values?: FormValues };
export type UiField = Pick<Field, "name" | "label" | "type" | "options" | "max" | "placeholder">;
type Row = Record<string, unknown> | null | undefined;

export const APPROVAL_STATUSES = ["pending", "approved", "rejected", "suspended"] as const;

/** Admin-only fields. Not part of the public registration form. */
export const ADMIN_FIELDS: UiField[] = [
    { name: "email", label: "Login email (optional)", type: "email", max: 200 },
    { name: "approval_status", label: "Approval status", type: "select", options: APPROVAL_STATUSES },
    { name: "active", label: "Live on the site (only when approved)", type: "checkbox" },
    { name: "rejection_reason", label: "Rejection or suspension reason", type: "textarea", max: 500 },
    { name: "sort_order", label: "Sort order (lower shows first)", type: "number", max: 100000 },
    { name: "rating", label: "Rating text (e.g. 4.8 from 120 reviews)", type: "text", max: 40 },
    { name: "admin_notes", label: "Admin notes (private)", type: "textarea", max: 2000 }
];

const ALL_FIELDS = SECTIONS.flatMap((section) => section.fields);
const text = (value: unknown) => (value === null || value === undefined ? "" : String(value));

/** Turns a saved pandit row and its private details into form values. Rupees are shown, not paise. */
export function toFormValues(pandit: Row, details: Row): FormValues {
    const values: FormValues = {};
    for (const field of ALL_FIELDS) {
        const raw = (field.table === "pandit" ? pandit : details)?.[field.name];
        if (field.type === "checkbox") values[field.name] = raw === true;
        else if (field.type === "chips") values[field.name] = Array.isArray(raw) ? raw.map(String) : [];
        else if (field.type === "list") values[field.name] = Array.isArray(raw) ? raw.join(", ") : "";
        else if (field.type === "rupees") values[field.name] = typeof raw === "number" ? String(raw / 100) : "";
        else values[field.name] = text(raw);
    }
    values.email = text(pandit?.email);
    values.approval_status = text(pandit?.approval_status) || "approved";
    values.active = pandit?.active === true;
    values.rejection_reason = text(pandit?.rejection_reason);
    values.sort_order = text(pandit?.sort_order ?? 0);
    values.rating = text(pandit?.rating);
    values.admin_notes = text(details?.admin_notes);
    values.remove_photo = false;
    return values;
}

/** Reads every submitted field back, so a failed save can show what the admin typed. */
export function readValues(form: FormData): FormValues {
    const values: FormValues = {};
    for (const field of [...ALL_FIELDS, ...ADMIN_FIELDS]) {
        if (field.type === "checkbox") values[field.name] = form.get(field.name) === "on";
        else if (field.type === "chips") values[field.name] = form.getAll(field.name).map(String);
        else values[field.name] = String(form.get(field.name) ?? "").slice(0, 2000);
    }
    values.remove_photo = form.get("remove_photo") === "on";
    return values;
}
