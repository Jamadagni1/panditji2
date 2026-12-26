import { selectRows } from "@/lib/supabase";

export type VendorStatus = "pending" | "approved" | "rejected" | "suspended";

export type Availability = { days: string[]; slots: string[]; offDates: string[] };

export type VendorRow = {
    id: string;
    user_id: string | null;
    name: string;
    phone: string;
    email: string | null;
    address: string;
    city: string;
    pincode: string;
    category: string;
    experience_years: number | null;
    languages: string[] | null;
    service_area: string;
    kyc_doc_url: string | null;
    bank_account_name: string | null;
    bank_ifsc: string | null;
    bank_account_last4: string | null;
    status: VendorStatus;
    rating: number | string | null;
    active: boolean;
    bio: string;
    photo_url: string | null;
    availability: Partial<Availability> | null;
    created_at: string;
};

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const SLOT_RE = /^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/;
export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const WEEK_DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

export const text = (value: unknown, max: number): string => {
    const s = typeof value === "string" ? value.trim() : "";
    return s.length <= max ? s : "";
};

export function stringList(value: unknown, maxItems: number, maxLen: number): string[] {
    if (!Array.isArray(value)) return [];
    return value
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter((item) => item.length > 0 && item.length <= maxLen)
        .slice(0, maxItems);
}

export function categoryKeyFor(vendorCategory: string): string {
    const lower = vendorCategory.toLowerCase();
    if (lower.includes("astro")) return "astrology";
    if (lower.includes("temple")) return "online_puja";
    if (lower.includes("product") || lower.includes("samagri")) return "samagri";
    if (lower.includes("event")) return "events";
    if (lower.includes("pilgrim")) return "pilgrimage";
    if (lower.includes("teacher") || lower.includes("course")) return "courses";
    if (lower.includes("yoga")) return "yoga";
    return "pandit";
}

export async function loadVendorForUser(userId: string): Promise<VendorRow | null> {
    const rows = await selectRows<VendorRow>(
        "vendors",
        `user_id=eq.${encodeURIComponent(userId)}&order=created_at.desc&limit=1`
    );
    return rows[0] ?? null;
}

/** Validates an availability payload. Returns an error message instead of a value when invalid. */
export function parseAvailability(raw: unknown): Availability | string {
    if (typeof raw !== "object" || raw === null) return "availability must be an object";
    const input = raw as Record<string, unknown>;
    const days = stringList(input.days, 7, 3).map((d) => d.toLowerCase());
    if (days.some((d) => !WEEK_DAYS.includes(d))) return "availability has an unknown day";
    const slots = stringList(input.slots, 30, 11);
    if (slots.some((s) => !SLOT_RE.test(s))) return "time slots must look like 09:00-11:00";
    const offDates = stringList(input.offDates, 120, 10);
    if (offDates.some((d) => !DATE_RE.test(d) || Number.isNaN(Date.parse(`${d}T00:00:00Z`)))) {
        return "off dates must be YYYY-MM-DD";
    }
    return { days: [...new Set(days)], slots: [...new Set(slots)], offDates: [...new Set(offDates)] };
}

const mediaBase = (): string => (process.env.SUPABASE_URL ?? "").replace(/\/$/, "");

/** Public URL of an object in the public "media" bucket. */
export const mediaPhotoUrl = (path: string): string => `${mediaBase()}/storage/v1/object/public/media/${path}`;

/** True only for a photo this user uploaded through /api/vendors/upload (path: vendors/<userId>/<uuid>.<ext>). */
export function isOwnPhotoUrl(url: string, userId: string): boolean {
    const base = mediaBase();
    const prefix = `${base}/storage/v1/object/public/media/`;
    if (!base || !url.startsWith(prefix) || !UUID_RE.test(userId)) return false;
    const rest = url.slice(prefix.length);
    return new RegExp(`^vendors/${userId}/[0-9a-f-]{36}\\.(jpg|png|webp)$`, "i").test(rest);
}
