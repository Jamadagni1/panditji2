"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";
import { selectRows, updateRow } from "@/lib/supabase";
import { recordAudit } from "../audit";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const withMsg = (path: string, key: "ok" | "err", msg: string) => `${path}${path.includes("?") ? "&" : "?"}${key}=${encodeURIComponent(msg)}`;
const message = (e: unknown) => (e instanceof Error ? e.message : "failed").slice(0, 300);

const isHttpsUrl = (raw: string) => {
    try {
        return new URL(raw).protocol === "https:";
    } catch {
        return false;
    }
};

type ChangeRow = { id: string; booking_id: string; requested_date: string; requested_time_slot: string | null; status: string };

/** Approves or rejects a customer's reschedule request. Approval moves the booking to the requested date and slot. */
async function resolveReschedule(formData: FormData, decision: "approved" | "rejected") {
    const admin = await requireAdmin("bookings");
    const id = String(formData.get("id") ?? "").trim();
    const back = "/admin/bookings";
    if (!UUID.test(id)) redirect(withMsg(back, "err", "Invalid reschedule request."));

    const [request] = await selectRows<ChangeRow>("booking_change_requests", `select=id,booking_id,requested_date,requested_time_slot,status&id=eq.${id}&limit=1`);
    if (!request || request.status !== "pending") redirect(withMsg(back, "err", "This request is no longer pending."));

    let failure = "";
    try {
        // Booking first: if the status write then fails, a retry re-applies the same values.
        if (decision === "approved") {
            const patch: Record<string, unknown> = { pooja_date: request.requested_date };
            if (request.requested_time_slot) patch.time_slot = request.requested_time_slot;
            await updateRow("bookings", request.booking_id, patch);
        }
        await updateRow("booking_change_requests", id, { status: decision }, "status=eq.pending");
    } catch (e) {
        failure = message(e);
    }
    if (!failure) {
        await recordAudit(admin.username, `booking_reschedule_${decision}`, "booking", request.booking_id, {
            request_id: id,
            requested_date: request.requested_date,
            requested_time_slot: request.requested_time_slot
        });
    }
    revalidatePath(back);
    redirect(failure ? withMsg(back, "err", failure) : withMsg(back, "ok", decision === "approved" ? "Reschedule approved." : "Reschedule rejected."));
}

export async function approveReschedule(formData: FormData) {
    await resolveReschedule(formData, "approved");
}

export async function rejectReschedule(formData: FormData) {
    await resolveReschedule(formData, "rejected");
}

/** Sets or clears the video call link an e-puja customer sees on the tracking page. */
export async function setVideoLink(formData: FormData) {
    const admin = await requireAdmin("bookings");
    const id = String(formData.get("id") ?? "").trim();
    const link = String(formData.get("video_link") ?? "").trim().slice(0, 500);
    const back = "/admin/bookings";
    if (!UUID.test(id)) redirect(withMsg(back, "err", "Invalid booking."));
    if (link && !isHttpsUrl(link)) redirect(withMsg(back, "err", "The video link must start with https://"));

    let failure = "";
    try {
        await updateRow("bookings", id, { video_link: link || null });
    } catch (e) {
        failure = message(e);
    }
    if (!failure) await recordAudit(admin.username, "booking_video_link", "booking", id, { set: Boolean(link) });
    revalidatePath(back);
    redirect(failure ? withMsg(back, "err", failure) : withMsg(back, "ok", link ? "Video link saved." : "Video link removed."));
}
