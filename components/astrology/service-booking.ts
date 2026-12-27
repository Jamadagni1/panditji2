import { useEffect, useState } from "react";
import { Lang } from "@/lib/i18n/config";

export type ServiceBookingKind = "astrology" | "yoga";

export type ServiceBookingInput = {
    bookingKind: ServiceBookingKind;
    fullName: string;
    phone: string;
    poojaType: string;
    address: string;
    lang: Lang;
    poojaDate?: string;
    preferredLanguage?: string;
    timeSlot?: string;
    specialInstructions?: string;
    serviceId?: string;
};

export type SessionUser = { name: string; phone: string } | null | undefined;

export type SaveBookingResult = { ok: true; id: string | null } | { ok: false; reason: "login" | "failed" };

export const MOBILE_RE = /^\+?[0-9 ]{10,15}$/;

/** Current signed-in user: undefined while loading, null when logged out. */
export function useSessionUser(): SessionUser {
    const [user, setUser] = useState<SessionUser>(undefined);
    useEffect(() => {
        fetch("/api/auth/me")
            .then((r) => r.json())
            .then((d) => setUser(d?.user ?? null))
            .catch(() => setUser(null));
    }, []);
    return user;
}

/** Saves a service booking through POST /api/bookings. Login and failure are reported, not hidden. */
export async function saveServiceBooking(input: ServiceBookingInput): Promise<SaveBookingResult> {
    try {
        const res = await fetch("/api/bookings", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(input)
        });
        if (res.status === 401) return { ok: false, reason: "login" };
        const data: { ok?: boolean; id?: unknown } | null = await res.json().catch(() => null);
        if (!res.ok || !data?.ok) return { ok: false, reason: "failed" };
        return { ok: true, id: typeof data.id === "string" ? data.id : null };
    } catch {
        return { ok: false, reason: "failed" };
    }
}

export type EnquiryInput = { topic: string; fullName: string; phone: string; message: string; lang: Lang };

/** Saves a guidance-only request through POST /api/enquiries (no payment, no booking). */
export async function saveEnquiry(input: EnquiryInput): Promise<SaveBookingResult> {
    try {
        const res = await fetch("/api/enquiries", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                fullName: input.fullName,
                phone: input.phone,
                topic: input.topic,
                message: input.message,
                lang: input.lang
            })
        });
        const data: { ok?: boolean; id?: unknown } | null = await res.json().catch(() => null);
        if (!res.ok || !data?.ok) return { ok: false, reason: "failed" };
        return { ok: true, id: typeof data.id === "string" ? data.id : null };
    } catch {
        return { ok: false, reason: "failed" };
    }
}
