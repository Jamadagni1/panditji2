"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";
import { categoryKeyFor } from "@/app/api/vendors/_lib/vendor";
import { COMMISSION_DEFAULTS } from "@/lib/marketplace-data";
import { deleteRow, insertRow, insertRowReturning, selectRows, updateRow } from "@/lib/supabase";
import { recordAudit } from "../audit";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const text = (formData: FormData, name: string) => String(formData.get(name) ?? "").trim();
const withMsg = (path: string, key: "ok" | "err", msg: string) => `${path}${path.includes("?") ? "&" : "?"}${key}=${encodeURIComponent(msg)}`;
const message = (e: unknown) => (e instanceof Error ? e.message : "failed").slice(0, 300);

/**
 * One pending payout per vendor. Includes completed, paid bookings with an amount that are not in any payout yet,
 * so a booking is settled once. Commission follows commission_rules by the service category.
 */
export async function createSettlements() {
    const admin = await requireAdmin("payments");
    const back = "/admin/payouts";
    let created = 0;
    let conflicts = 0;
    let failure = "";
    try {
        const [bookings, services, rules, payouts, vendors] = await Promise.all([
            selectRows<{ id: string; service_id: string | null; vendor_id: string | null; amount_paise: number }>(
                "bookings",
                "select=id,service_id,vendor_id,amount_paise&payment_status=eq.paid&amount_paise=gt.0&or=(vendor_id.not.is.null,service_id.not.is.null)&and=(or(status.eq.done,tracking_stage.eq.completed))&limit=5000"
            ),
            selectRows<{ id: string; vendor_id: string; category: string }>("service_catalog", "select=id,vendor_id,category&vendor_id=not.is.null&limit=5000"),
            selectRows<{ category: string; percent: number }>("commission_rules", "select=category,percent&limit=200"),
            selectRows<{ booking_ids: string[] }>("payouts", "select=booking_ids&limit=10000"),
            selectRows<{ id: string; category: string }>("vendors", "select=id,category&limit=5000")
        ]);

        // payout_items has a unique booking_id, so it is the real guard; booking_ids is kept for older rows.
        let claimed: { booking_id: string }[] = [];
        try {
            claimed = await selectRows<{ booking_id: string }>("payout_items", "select=booking_id&limit=50000");
        } catch (error) {
            console.error("payout_items read failed", error);
        }
        const settled = new Set([...payouts.flatMap((p) => p.booking_ids ?? []), ...claimed.map((c) => c.booking_id)]);
        const serviceById = new Map(services.map((s) => [s.id, s]));
        const rateMap = new Map<string, number>();
        for (const r of rules) {
            const pct = Number(r.percent);
            if (r.category && Number.isFinite(pct)) rateMap.set(r.category.trim().toLowerCase(), pct);
        }
        const rateFor = (category: string) => rateMap.get(category) ?? (COMMISSION_DEFAULTS as Record<string, number>)[category] ?? 15;

        const byVendor = new Map<string, { gross: number; commission: number; bookingIds: string[] }>();
        for (const b of bookings) {
            if (settled.has(b.id)) continue;
            const service = b.service_id ? serviceById.get(b.service_id) : undefined;
            const vendorId = b.vendor_id ?? service?.vendor_id;
            if (!vendorId) continue;
            const category = service?.category ?? categoryKeyFor(vendors.find((v) => v.id === vendorId)?.category ?? "");
            const amount = Number(b.amount_paise);
            if (!Number.isFinite(amount) || amount <= 0) continue;
            const commission = Math.round((amount * rateFor(category.trim().toLowerCase())) / 100);
            const entry = byVendor.get(vendorId) ?? { gross: 0, commission: 0, bookingIds: [] };
            entry.gross += amount;
            entry.commission += commission;
            entry.bookingIds.push(b.id);
            byVendor.set(vendorId, entry);
        }

        for (const [vendorId, entry] of byVendor) {
            const payout = await insertRowReturning<{ id?: string }>("payouts", {
                vendor_id: vendorId,
                amount_paise: entry.gross - entry.commission,
                commission_paise: entry.commission,
                booking_ids: entry.bookingIds,
                status: "pending"
            });
            if (!payout?.id) throw new Error("payout was not created");
            try {
                // One insert for all bookings of this payout: if any booking is already claimed, the whole insert fails.
                await insertRow("payout_items", entry.bookingIds.map((booking_id) => ({ payout_id: payout.id, booking_id })));
            } catch (error) {
                // payout_items not created yet (migration not applied): keep the payout as before.
                if (/PGRST205|42P01|schema cache/.test(String(error))) {
                    created += 1;
                    continue;
                }
                await deleteRow("payouts", payout.id);
                if (String(error).includes("23505")) {
                    conflicts += 1;
                    continue;
                }
                throw error;
            }
            created += 1;
        }
    } catch (e) {
        failure = message(e);
    }

    if (created) await recordAudit(admin.username, "settlements_created", "payout", "", { vendors: created, conflicts });
    revalidatePath(back);
    redirect(
        failure
            ? withMsg(back, "err", failure)
            : withMsg(
                  back,
                  "ok",
                  created
                      ? `Created ${created} pending settlement(s).${conflicts ? ` ${conflicts} vendor(s) skipped: bookings were already settled by another request.` : ""}`
                      : conflicts
                        ? "Bookings were already settled by another request. Nothing new was created."
                        : "No new completed, paid bookings to settle."
              )
    );
}

export async function markPayoutPaid(formData: FormData) {
    const admin = await requireAdmin("payments");
    const id = text(formData, "id");
    const reference = text(formData, "reference").slice(0, 200);
    const back = "/admin/payouts";
    if (!UUID.test(id)) redirect(withMsg(back, "err", "Invalid payout."));
    if (!reference) redirect(withMsg(back, "err", "Enter the bank or UPI reference."));

    let failure = "";
    try {
        await updateRow("payouts", id, { status: "paid", reference, paid_at: new Date().toISOString() }, "status=eq.pending");
    } catch (e) {
        failure = message(e);
    }
    if (!failure) await recordAudit(admin.username, "payout_paid", "payout", id, { reference });
    revalidatePath(back);
    redirect(failure ? withMsg(back, "err", failure) : withMsg(back, "ok", "Payout marked paid."));
}
