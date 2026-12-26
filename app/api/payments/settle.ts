import { selectRows, updateRow } from "@/lib/supabase";
import { notify } from "@/lib/notify";

/** Server-only. Shared by create, verify and webhook routes. */
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type PayTargetType = "order" | "booking";

export type PaymentRow = {
    id: string;
    user_id: string | null;
    target_type: PayTargetType;
    target_id: string;
    amount_paise: number;
    gateway_order_id: string;
    gateway_payment_id: string | null;
    status: "created" | "paid" | "failed" | "refunded";
};

export type PayTarget = {
    id: string;
    user_id: string | null;
    /** Amount the customer must pay in paise, or null when the price is not server-verified. */
    payableAmountPaise: number | null;
    phone: string;
    paymentStatus: string;
    cancelled: boolean;
    referralCode: string | null;
};

type OrderRow = { id: string; user_id: string | null; total_paise: number; phone: string; payment_status: string | null; status: string | null; referral_code: string | null };
type BookingRow = {
    id: string;
    user_id: string | null;
    amount_paise: number | null;
    price_verified: boolean | null;
    phone: string;
    payment_status: string | null;
    status: string | null;
    tracking_stage: string | null;
};

export async function loadTarget(targetType: PayTargetType, targetId: string): Promise<PayTarget | null> {
    const id = encodeURIComponent(targetId);
    if (targetType === "order") {
        const [row] = await selectRows<OrderRow>(
            "orders",
            `select=id,user_id,total_paise,phone,payment_status,status,referral_code&id=eq.${id}&limit=1`
        );
        if (!row) return null;
        return {
            id: row.id,
            user_id: row.user_id,
            payableAmountPaise: row.total_paise > 0 ? row.total_paise : null,
            phone: row.phone,
            paymentStatus: row.payment_status ?? "unpaid",
            cancelled: row.status === "cancelled",
            referralCode: row.referral_code
        };
    }
    const [row] = await selectRows<BookingRow>(
        "bookings",
        `select=id,user_id,amount_paise,price_verified,phone,payment_status,status,tracking_stage&id=eq.${id}&limit=1`
    );
    if (!row) return null;
    const verified = row.price_verified === true && typeof row.amount_paise === "number" && row.amount_paise > 0;
    return {
        id: row.id,
        user_id: row.user_id,
        payableAmountPaise: verified ? row.amount_paise : null,
        phone: row.phone,
        paymentStatus: row.payment_status ?? "unpaid",
        cancelled: row.status === "cancelled" || row.tracking_stage === "cancelled",
        referralCode: null
    };
}

export async function findPaymentByGatewayOrder(gatewayOrderId: string): Promise<PaymentRow | null> {
    const [row] = await selectRows<PaymentRow>("payments", `gateway_order_id=eq.${encodeURIComponent(gatewayOrderId)}&limit=1`);
    return row ?? null;
}

async function countReferralUse(code: string): Promise<void> {
    const [row] = await selectRows<{ id: string; uses: number }>(
        "referral_codes",
        `select=id,uses&code=eq.${encodeURIComponent(code)}&limit=1`
    );
    if (row) await updateRow("referral_codes", row.id, { uses: row.uses + 1 });
}

/**
 * Marks a captured gateway payment as paid. Safe to repeat: the target is updated first, so a failed
 * attempt is retried by the gateway, and an already-paid payment row is returned as a no-op.
 */
export async function settlePayment(payment: PaymentRow, gatewayPaymentId: string): Promise<"paid" | "already_paid"> {
    if (payment.status === "paid") return "already_paid";

    const table = payment.target_type === "order" ? "orders" : "bookings";
    const target = await loadTarget(payment.target_type, payment.target_id);
    await updateRow(table, payment.target_id, { payment_status: "paid" });
    if (payment.target_type === "booking") {
        await updateRow("bookings", payment.target_id, { tracking_stage: "payment_confirmed" }, "tracking_stage=eq.requested");
    }
    await updateRow("payments", payment.id, { status: "paid", gateway_payment_id: gatewayPaymentId });

    if (target?.referralCode) {
        try {
            await countReferralUse(target.referralCode);
        } catch (error) {
            console.error("referral use count failed", error);
        }
    }

    if (target?.phone) {
        await notify({
            phone: target.phone,
            subject: "Payment received",
            message: `Payment received for your Panditji Seva ${payment.target_type === "order" ? "order" : "booking"}. Thank you. We will confirm details on WhatsApp.`
        });
    }
    return "paid";
}
