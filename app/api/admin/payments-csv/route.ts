import { NextResponse } from "next/server";
import { apiAdmin } from "@/lib/admin-auth";
import { COMMISSION_DEFAULTS } from "@/lib/marketplace-data";
import { selectRows } from "@/lib/supabase";

export const dynamic = "force-dynamic";

type CommissionRuleRow = { category: string; percent: number };
type BookingRow = {
    id: string;
    created_at: string;
    full_name: string;
    phone: string;
    pooja_type: string;
    status: string;
    booking_kind?: string | null;
    amount_paise?: number | null;
    payment_status?: string | null;
};
type OrderRow = {
    id: string;
    created_at: string;
    full_name: string;
    phone: string;
    status: string;
    total_paise?: number | null;
    payment_status?: string | null;
    coupon_code?: string | null;
};

type PaymentRow = {
    target_type: string;
    target_id: string;
    gateway: string;
    gateway_order_id: string;
    gateway_payment_id: string | null;
};

/** Cells starting with = + - @ (after optional whitespace) are neutralised so spreadsheets do not run them as formulas. */
function csvCell(value: unknown): string {
    const raw = String(value ?? "");
    const safe = /^\s*[=+\-@]/.test(raw) ? `'${raw}` : raw;
    return `"${safe.replace(/"/g, '""')}"`;
}

function normalizeCategory(raw: string | null | undefined, source: "booking" | "order"): string {
    if (source === "order") return "samagri";
    const key = (raw ?? "pandit").trim().toLowerCase();
    if (!key || key === "home") return "pandit";
    if (key === "kundli") return "astrology";
    if (key === "event") return "events";
    if (key === "course") return "courses";
    return key;
}

const toInr = (paise: number) => (paise / 100).toFixed(2);

async function safeSelect<T>(table: string, query: string): Promise<T[]> {
    try {
        return await selectRows<T>(table, query);
    } catch {
        return [];
    }
}

export async function GET() {
    const admin = await apiAdmin("payments");
    if (admin === "unauthenticated") return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    if (admin === "forbidden") return NextResponse.json({ error: "forbidden" }, { status: 403 });

    const [rules, bookings, orders, payments] = await Promise.all([
        safeSelect<CommissionRuleRow>("commission_rules", "select=category,percent&limit=200"),
        safeSelect<BookingRow>(
            "bookings",
            "select=id,created_at,full_name,phone,pooja_type,status,booking_kind,amount_paise,payment_status&order=created_at.desc&limit=5000"
        ),
        safeSelect<OrderRow>(
            "orders",
            "select=id,created_at,full_name,phone,status,total_paise,payment_status,coupon_code&order=created_at.desc&limit=5000"
        ),
        safeSelect<PaymentRow>("payments", "select=target_type,target_id,gateway,gateway_order_id,gateway_payment_id&order=created_at.desc&limit=5000")
    ]);

    // Gateway ids per target. A target can have several attempts; they are joined with "; ".
    const gatewayFor = (targetType: "booking" | "order", targetId: string) => {
        const hits = payments.filter((p) => p.target_type === targetType && p.target_id === targetId);
        return {
            gateway: [...new Set(hits.map((p) => p.gateway))].join("; "),
            orderId: hits.map((p) => p.gateway_order_id).join("; "),
            paymentId: hits.map((p) => p.gateway_payment_id ?? "").filter(Boolean).join("; ")
        };
    };

    const rateMap: Record<string, number> = { ...(COMMISSION_DEFAULTS as Record<string, number>) };
    for (const r of rules) {
        const pct = Number(r.percent);
        if (r.category && Number.isFinite(pct) && pct >= 0 && pct <= 100) {
            rateMap[r.category.trim().toLowerCase()] = pct;
        }
    }
    const rateFor = (cat: string) => (cat in rateMap ? rateMap[cat] : 15);

    const rows: { sortKey: string; line: string }[] = [];

    for (const b of bookings) {
        const amt = Math.max(0, Number(b.amount_paise ?? 0) || 0);
        const cat = normalizeCategory(b.booking_kind, "booking");
        const pct = rateFor(cat);
        const exclude = b.status === "cancelled" || b.payment_status === "refunded";
        const comm = exclude ? 0 : Math.round((amt * pct) / 100);
        const payable = exclude ? 0 : Math.max(0, amt - comm);
        const gw = gatewayFor("booking", b.id);
        rows.push({
            sortKey: b.created_at,
            line: [
                "booking",
                b.id,
                b.created_at,
                b.full_name,
                b.phone,
                cat,
                b.pooja_type,
                toInr(amt),
                pct,
                toInr(comm),
                toInr(payable),
                gw.gateway,
                gw.orderId,
                gw.paymentId,
                b.payment_status ?? "unpaid",
                b.status
            ].map(csvCell).join(",")
        });
    }

    for (const o of orders) {
        const amt = Math.max(0, Number(o.total_paise ?? 0) || 0);
        const cat = normalizeCategory("samagri", "order");
        const pct = rateFor(cat);
        const exclude = o.status === "cancelled" || o.payment_status === "refunded";
        const comm = exclude ? 0 : Math.round((amt * pct) / 100);
        const payable = exclude ? 0 : Math.max(0, amt - comm);
        const gw = gatewayFor("order", o.id);
        rows.push({
            sortKey: o.created_at,
            line: [
                "order",
                o.id,
                o.created_at,
                o.full_name,
                o.phone,
                cat,
                o.coupon_code ? `Order (${o.coupon_code})` : "Marketplace Order",
                toInr(amt),
                pct,
                toInr(comm),
                toInr(payable),
                gw.gateway,
                gw.orderId,
                gw.paymentId,
                o.payment_status ?? "unpaid",
                o.status
            ].map(csvCell).join(",")
        });
    }

    rows.sort((a, b) => (a.sortKey < b.sortKey ? 1 : -1));

    const header = [
        "Source",
        "ID",
        "Created At",
        "Customer",
        "Phone",
        "Category",
        "Item / Puja",
        "Amount (INR)",
        "Commission (%)",
        "Commission (INR)",
        "Vendor Payable (INR)",
        "Gateway",
        "Gateway Order ID",
        "Gateway Payment ID",
        "Payment Status",
        "Status"
    ].map(csvCell).join(",");

    const csv = `${header}\n${rows.map((r) => r.line).join("\n")}\n`;
    const dateStamp = new Date().toISOString().slice(0, 10);

    return new Response(csv, {
        status: 200,
        headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": `attachment; filename="panditji-seva-payments-${dateStamp}.csv"`,
            "Cache-Control": "no-store"
        }
    });
}
