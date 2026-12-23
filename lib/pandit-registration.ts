/** Field list and validation shared by the public pandit registration form and the admin pandit editor. */
import { PANDIT_CITIES, PREFERRED_LANGUAGES, TIME_SLOTS } from "@/lib/pandit-booking-data";

export type FieldType =
    | "text" | "tel" | "email" | "date" | "number" | "rupees" | "textarea"
    | "select" | "chips" | "list" | "checkbox";

export type Field = {
    /** Form input name, and the database column it is saved to. */
    name: string;
    label: string;
    type: FieldType;
    /** "pandit" = public.pandits, "details" = private public.pandit_details. */
    table: "pandit" | "details";
    required?: boolean;
    max?: number;
    options?: readonly string[];
    placeholder?: string;
    pattern?: RegExp;
    patternError?: string;
};

export type Section = { title: string; icon: string; fields: Field[] };

const PHONE = /^\+?[0-9]{10,15}$/;
const PHONE_ERROR = "Enter a 10 to 15 digit phone number.";
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

export const SECTIONS: Section[] = [
    {
        title: "Personal Details",
        icon: "fas fa-user",
        fields: [
            { name: "name", label: "Full Name / Acharya Name", type: "text", table: "pandit", required: true, max: 100 },
            { name: "father_name", label: "Father's Name", type: "text", table: "details", max: 100 },
            { name: "date_of_birth", label: "Date of Birth", type: "date", table: "details" },
            { name: "gender", label: "Gender", type: "select", table: "details", options: ["Male", "Female", "Other"] }
        ]
    },
    {
        title: "Contact and Address",
        icon: "fas fa-location-dot",
        fields: [
            { name: "phone", label: "Phone Number", type: "tel", table: "pandit", required: true, pattern: PHONE, patternError: PHONE_ERROR },
            { name: "whatsapp", label: "WhatsApp Number", type: "tel", table: "details", pattern: PHONE, patternError: PHONE_ERROR },
            { name: "alt_phone", label: "Alternate Phone", type: "tel", table: "details", pattern: PHONE, patternError: PHONE_ERROR },
            { name: "address", label: "Full Address", type: "textarea", table: "details", required: true, max: 500 },
            { name: "city", label: "City", type: "text", table: "pandit", required: true, max: 100, options: PANDIT_CITIES },
            { name: "state", label: "State", type: "text", table: "details", required: true, max: 80 },
            { name: "pincode", label: "Pincode", type: "text", table: "details", required: true, pattern: /^[0-9]{6}$/, patternError: "Enter a 6 digit pincode." },
            { name: "service_areas", label: "Areas You Serve (comma-separated)", type: "list", table: "details" }
        ]
    },
    {
        title: "Experience and Services",
        icon: "fas fa-om",
        fields: [
            { name: "experience_years", label: "Experience (Years)", type: "number", table: "pandit", required: true, max: 80 },
            { name: "qualification", label: "Qualification", type: "text", table: "details", max: 200, placeholder: "Shastri, Acharya, Karmakand diploma" },
            { name: "gurukul", label: "Gurukul / Institution", type: "text", table: "details", max: 200 },
            { name: "sampradaya", label: "Sampradaya / Veda Shakha", type: "text", table: "details", max: 100 },
            { name: "gotra", label: "Gotra", type: "text", table: "details", max: 80 },
            { name: "languages", label: "Languages Known", type: "chips", table: "pandit", required: true, options: PREFERRED_LANGUAGES },
            { name: "specialties", label: "Pujas You Perform (comma-separated)", type: "list", table: "pandit", required: true, placeholder: "Griha Pravesh, Rudrabhishek, Vivah Sanskar" },
            { name: "bio", label: "About You", type: "textarea", table: "pandit", max: 2000 }
        ]
    },
    {
        title: "Availability and Dakshina",
        icon: "fas fa-calendar-days",
        fields: [
            { name: "available_days", label: "Available Days", type: "chips", table: "details", options: DAYS },
            { name: "available_slots", label: "Available Time Slots", type: "chips", table: "pandit", options: TIME_SLOTS },
            { name: "travel_radius_km", label: "Travel Distance (km)", type: "number", table: "details", max: 5000 },
            { name: "starting_dakshina_paise", label: "Starting Dakshina (₹)", type: "rupees", table: "details", max: 1000000 },
            { name: "online_puja", label: "I can perform online puja", type: "checkbox", table: "details" }
        ]
    },
    {
        title: "Verification and Payout",
        icon: "fas fa-shield-halved",
        fields: [
            { name: "id_type", label: "Government ID Type", type: "select", table: "details", options: ["Aadhaar", "PAN", "Voter ID", "Passport", "Driving Licence"] },
            { name: "id_last4", label: "Last 4 Characters of ID", type: "text", table: "details", max: 4, pattern: /^[A-Za-z0-9]{4}$/, patternError: "Enter only the last 4 characters of the ID." },
            { name: "upi_id", label: "UPI ID", type: "text", table: "pandit", max: 100, pattern: /^[\w.-]{2,}@[A-Za-z]{2,}$/, patternError: "Enter a valid UPI ID." },
            { name: "account_holder", label: "Account Holder Name", type: "text", table: "details", max: 100 },
            { name: "account_number", label: "Bank Account Number", type: "text", table: "details", pattern: /^[0-9]{6,20}$/, patternError: "Enter a 6 to 20 digit account number." },
            { name: "ifsc", label: "IFSC Code", type: "text", table: "details", pattern: /^[A-Za-z]{4}0[A-Za-z0-9]{6}$/, patternError: "Enter a valid IFSC code." }
        ]
    }
];

export const PHOTO_MAX_BYTES = 4 * 1024 * 1024;
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** A flat shape on purpose: this project compiles with `strict: false`, where a union on `ok` is not narrowed. */
export type Parsed = {
    ok: boolean;
    pandit?: Record<string, unknown>;
    details?: Record<string, unknown>;
    error?: string;
    /** `error` before {label} and {max} were filled in, so it can be translated. */
    template?: string;
    field?: string;
};

function isDate(value: string): boolean {
    const time = Date.parse(`${value}T00:00:00Z`);
    return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(time) && new Date(time).toISOString().startsWith(value) && time < Date.now();
}

/**
 * Reads every field in SECTIONS from the form. With `strict` (public registration) required fields must be filled;
 * without it (admin editing older profiles) only the name is required.
 */
export function parsePandit(form: FormData, strict: boolean): Parsed {
    const pandit: Record<string, unknown> = {};
    const details: Record<string, unknown> = {};

    for (const field of SECTIONS.flatMap((s) => s.fields)) {
        const target = field.table === "pandit" ? pandit : details;
        const required = field.required && (strict || field.name === "name");
        const fail = (template: string): Parsed => ({
            ok: false,
            error: template.replace("{label}", field.label).replace("{max}", String(field.max)),
            template,
            field: field.name
        });
        const missing = () => fail("{label} is required.");

        if (field.type === "checkbox") {
            target[field.name] = form.get(field.name) === "on";
            continue;
        }

        if (field.type === "chips" || field.type === "list") {
            const raw = form.getAll(field.name).map(String);
            const items = (field.type === "list" ? raw.flatMap((v) => v.split(/[\n,]+/)) : raw)
                .map((v) => v.trim().slice(0, 80))
                .filter((v) => v && (field.type !== "chips" || !strict || field.options?.includes(v)));
            if (required && !items.length) return missing();
            target[field.name] = Array.from(new Set(items)).slice(0, 30);
            continue;
        }

        let value = String(form.get(field.name) ?? "").trim();
        if (field.type === "tel") value = value.replace(/[\s()-]/g, "");
        if (field.name === "ifsc") value = value.toUpperCase();
        if (!value) {
            if (required) return missing();
            target[field.name] = null;
            continue;
        }

        if (field.type === "number" || field.type === "rupees") {
            const n = Number(value);
            if (!Number.isInteger(n) || n < 0 || n > (field.max ?? Number.MAX_SAFE_INTEGER)) {
                return fail("{label}: enter a whole number from 0 to {max}.");
            }
            target[field.name] = field.type === "rupees" ? n * 100 : n;
            continue;
        }
        if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return fail("Enter a valid email address.");
        if (field.type === "date" && !isDate(value)) return fail("{label}: enter a valid past date.");
        if (field.type === "select" && !field.options?.includes(value)) return fail("{label}: choose an option from the list.");
        if (field.pattern && !field.pattern.test(value)) return fail(field.patternError ?? "{label} is not valid.");
        target[field.name] = value.slice(0, field.max ?? 200);
    }

    return { ok: true, pandit, details };
}
