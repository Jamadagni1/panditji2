"use client";

import { useActionState } from "react";
import { SECTIONS } from "@/lib/pandit-registration";
import { ADMIN_FIELDS, type FormState, type FormValues, type UiField } from "./values";

type Props = {
    action: (state: FormState, formData: FormData) => Promise<FormState>;
    initial: FormValues;
    hidden?: Record<string, string>;
    photoUrl?: string | null;
    submitLabel: string;
};

const INPUT_TYPES: Record<string, string> = { text: "text", list: "text", tel: "tel", email: "email", date: "date", number: "number", rupees: "number" };

/** Full pandit editor: every registration field plus admin-only fields. Shows the typed values again after a validation error. */
export default function PanditForm({ action, initial, hidden = {}, photoUrl = null, submitLabel }: Props) {
    const [state, formAction, pending] = useActionState(action, {});
    const values = state.values ?? initial;

    const str = (name: string): string => {
        const value = values[name];
        if (Array.isArray(value)) return value.join(", ");
        return typeof value === "string" ? value : "";
    };
    const picked = (name: string): string[] => {
        const value = values[name];
        return Array.isArray(value) ? value : [];
    };
    const flag = (name: string) => values[name] === true;

    const render = (field: UiField) => {
        const label = <span>{field.label}</span>;
        const bad = state.field === field.name ? true : undefined;

        if (field.type === "checkbox") {
            return (
                <label className="field bool" key={field.name}>
                    <input type="checkbox" name={field.name} defaultChecked={flag(field.name)} />
                    {label}
                </label>
            );
        }

        if (field.type === "chips") {
            const selected = picked(field.name);
            return (
                <div className="field" key={field.name}>
                    {label}
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 16px" }}>
                        {/* Saved values outside the preset list are kept as ticked options, so saving does not drop them. */}
                        {Array.from(new Set([...(field.options ?? []), ...selected])).map((option) => (
                            <label key={option} style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 400 }}>
                                <input type="checkbox" name={field.name} value={option} defaultChecked={selected.includes(option)} />
                                {option}
                            </label>
                        ))}
                    </div>
                </div>
            );
        }

        if (field.type === "select" || (field.options && field.type === "text")) {
            const current = str(field.name);
            const options = field.options ?? [];
            return (
                <label className="field" key={field.name}>
                    {label}
                    <select name={field.name} defaultValue={current} aria-invalid={bad}>
                        <option value="">Choose...</option>
                        {!!current && !options.includes(current) && <option value={current}>{current}</option>}
                        {options.map((option) => (
                            <option key={option} value={option}>{option}</option>
                        ))}
                    </select>
                </label>
            );
        }

        if (field.type === "textarea") {
            return (
                <label className="field textarea" key={field.name}>
                    {label}
                    <textarea name={field.name} rows={4} defaultValue={str(field.name)} maxLength={field.max} aria-invalid={bad} />
                </label>
            );
        }

        const numeric = field.type === "number" || field.type === "rupees";
        return (
            <label className="field" key={field.name}>
                {label}
                <input
                    type={INPUT_TYPES[field.type] ?? "text"}
                    name={field.name}
                    defaultValue={str(field.name)}
                    placeholder={field.placeholder}
                    maxLength={numeric ? undefined : field.max}
                    min={numeric ? 0 : undefined}
                    step={numeric ? 1 : undefined}
                    aria-invalid={bad}
                />
            </label>
        );
    };

    return (
        <form action={formAction} className="card">
            {Object.entries(hidden).map(([name, value]) => (
                <input key={name} type="hidden" name={name} value={value} />
            ))}
            {state.error && <p className="err" role="alert">{state.error}</p>}

            <section>
                <h2>Profile photo</h2>
                <div className="rform">
                    <label className="field">
                        <span>Photo (JPG, PNG or WebP, up to 4 MB)</span>
                        <input type="file" name="photo" accept="image/jpeg,image/png,image/webp" />
                    </label>
                    {photoUrl && (
                        <div className="field">
                            <span>Current photo</span>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={photoUrl} alt="" width={120} height={120} style={{ objectFit: "cover", borderRadius: 8, border: "1px solid var(--border)" }} />
                            <label className="field bool">
                                <input type="checkbox" name="remove_photo" defaultChecked={flag("remove_photo")} />
                                <span>Remove current photo</span>
                            </label>
                        </div>
                    )}
                </div>
            </section>

            {SECTIONS.map((section) => (
                <section key={section.title}>
                    <h2>{section.title}</h2>
                    <div className="rform">{section.fields.map((field) => render(field))}</div>
                </section>
            ))}

            <section>
                <h2>Admin only (never shown on the public site)</h2>
                <div className="rform">{ADMIN_FIELDS.map((field) => render(field))}</div>
            </section>

            <div className="actions">
                <button type="submit" disabled={pending}>{pending ? "Saving..." : submitLabel}</button>
            </div>
        </form>
    );
}
