import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { COMMISSION_DEFAULTS } from "@/lib/marketplace-data";
import { selectRows } from "@/lib/supabase";
import Shell from "../Shell";

export const dynamic = "force-dynamic";

type CommissionRuleRow = {
    id?: string;
    category: string;
    percent: number;
};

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

type SettlementBucket = {
    category: string;
    count: number;
    grossPaise: number;
    ratePct: number;
    commissionPaise: number;
    vendorPayablePaise: number;
    refundPaise: number;
};

type GatewayRow = {
    target_type: "booking" | "order";
    target_id: string;
    gateway_order_id: string;
    gateway_payment_id: string | null;
};

/** Gateway ids for one booking or order; a target can have several payment attempts. */
function gatewayIds(rows: GatewayRow[], type: "booking" | "order", id: string) {
    const hits = rows.filter((p) => p.target_type === type && p.target_id === id);
    return {
        gatewayOrderId: hits.map((p) => p.gateway_order_id).join(", "),
        gatewayPaymentId: hits.map((p) => p.gateway_payment_id ?? "").filter(Boolean).join(", ")
    };
}

type LedgerRow = {
    source: "Booking" | "Order";
    id: string;
    createdAt: string;
    customer: string;
    category: string;
    item: string;
    amountPaise: number;
    ratePct: number;
    commissionPaise: number;
    vendorPayablePaise: number;
    paymentStatus: string;
    status: string;
    gatewayOrderId: string;
    gatewayPaymentId: string;
};

const formatINR = (paise: number) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: paise % 100 === 0 ? 0 : 2
    }).format(paise / 100);

function normalizeCategory(raw: string | null | undefined, source: "booking" | "order"): string {
    if (source === "order") return "samagri";
    const key = (raw ?? "pandit").trim().toLowerCase();
    if (!key || key === "home") return "pandit";
    if (key === "kundli") return "astrology";
    if (key === "event") return "events";
    if (key === "course") return "courses";
    return key;
}

async function safeSelect<T>(table: string, query: string): Promise<{ rows: T[]; error: string }> {
    try {
        return { rows: await selectRows<T>(table, query), error: "" };
    } catch (e) {
        return { rows: [], error: e instanceof Error ? e.message.slice(0, 160) : `${table} unavailable` };
    }
}

export default async function AdminPaymentsPage() {
    const admin = await requireAdmin("payments");

    const [rulesRes, bookingsRes, ordersRes, paymentsRes] = await Promise.all([
        safeSelect<CommissionRuleRow>("commission_rules", "select=id,category,percent&order=category.asc&limit=200"),
        safeSelect<BookingRow>(
            "bookings",
            "select=id,created_at,full_name,phone,pooja_type,status,booking_kind,amount_paise,payment_status&order=created_at.desc&limit=1000"
        ),
        safeSelect<OrderRow>(
            "orders",
            "select=id,created_at,full_name,phone,status,total_paise,payment_status,coupon_code&order=created_at.desc&limit=1000"
        ),
        safeSelect<GatewayRow>(
            "payments",
            "select=target_type,target_id,gateway_order_id,gateway_payment_id&order=created_at.desc&limit=3000"
        )
    ]);

    const rateMap: Record<string, number> = { ...(COMMISSION_DEFAULTS as Record<string, number>) };
    const usingDbRates = rulesRes.rows.length > 0;
    for (const r of rulesRes.rows) {
        const pct = Number(r.percent);
        if (r.category && Number.isFinite(pct) && pct >= 0 && pct <= 100) {
            rateMap[r.category.trim().toLowerCase()] = pct;
        }
    }

    const rateFor = (cat: string) => (cat in rateMap ? rateMap[cat] : 15);

    const warnings = [
        !usingDbRates && "Using default commission rates (commission_rules table empty or not migrated yet).",
        bookingsRes.error && `Bookings query note: ${bookingsRes.error}`,
        ordersRes.error && `Orders query note: ${ordersRes.error}`
    ].filter(Boolean) as string[];

    const buckets = new Map<string, SettlementBucket>();
    const ledger: LedgerRow[] = [];

    let bookingsRevenuePaise = 0;
    let ordersRevenuePaise = 0;
    let totalCommissionPaise = 0;
    let totalVendorPayablePaise = 0;
    let refundPaise = 0;
    let refundCount = 0;
    let paidCount = 0;
    let unpaidCount = 0;

    const getBucket = (cat: string) => {
        const existing = buckets.get(cat);
        if (existing) return existing;
        const created: SettlementBucket = {
            category: cat,
            count: 0,
            grossPaise: 0,
            ratePct: rateFor(cat),
            commissionPaise: 0,
            vendorPayablePaise: 0,
            refundPaise: 0
        };
        buckets.set(cat, created);
        return created;
    };

    for (const b of bookingsRes.rows) {
        const amt = Math.max(0, Number(b.amount_paise ?? 0) || 0);
        const cat = normalizeCategory(b.booking_kind, "booking");
        const pct = rateFor(cat);
        const comm = b.status === "cancelled" || b.payment_status === "refunded" ? 0 : Math.round((amt * pct) / 100);
        const payable = b.status === "cancelled" || b.payment_status === "refunded" ? 0 : Math.max(0, amt - comm);
        const bucket = getBucket(cat);
        bucket.count += 1;

        if (b.payment_status === "refunded") {
            refundPaise += amt;
            refundCount += 1;
            bucket.refundPaise += amt;
        } else if (b.status !== "cancelled") {
            bookingsRevenuePaise += amt;
            totalCommissionPaise += comm;
            totalVendorPayablePaise += payable;
            bucket.grossPaise += amt;
            bucket.commissionPaise += comm;
            bucket.vendorPayablePaise += payable;
        }

        if (b.payment_status === "paid") paidCount += 1;
        else if (b.payment_status !== "refunded") unpaidCount += 1;

        ledger.push({
            source: "Booking",
            id: b.id,
            createdAt: b.created_at,
            customer: b.full_name,
            category: cat,
            item: b.pooja_type,
            amountPaise: amt,
            ratePct: pct,
            commissionPaise: comm,
            vendorPayablePaise: payable,
            ...gatewayIds(paymentsRes.rows, "booking", b.id),
            paymentStatus: b.payment_status ?? "unpaid",
            status: b.status
        });
    }

    for (const o of ordersRes.rows) {
        const amt = Math.max(0, Number(o.total_paise ?? 0) || 0);
        const cat = normalizeCategory("samagri", "order");
        const pct = rateFor(cat);
        const comm = o.status === "cancelled" || o.payment_status === "refunded" ? 0 : Math.round((amt * pct) / 100);
        const payable = o.status === "cancelled" || o.payment_status === "refunded" ? 0 : Math.max(0, amt - comm);
        const bucket = getBucket(cat);
        bucket.count += 1;

        if (o.payment_status === "refunded") {
            refundPaise += amt;
            refundCount += 1;
            bucket.refundPaise += amt;
        } else if (o.status !== "cancelled") {
            ordersRevenuePaise += amt;
            totalCommissionPaise += comm;
            totalVendorPayablePaise += payable;
            bucket.grossPaise += amt;
            bucket.commissionPaise += comm;
            bucket.vendorPayablePaise += payable;
        }

        if (o.payment_status === "paid") paidCount += 1;
        else if (o.payment_status !== "refunded") unpaidCount += 1;

        ledger.push({
            source: "Order",
            id: o.id,
            createdAt: o.created_at,
            customer: o.full_name,
            category: cat,
            item: o.coupon_code ? `Order (${o.coupon_code})` : "Marketplace Order",
            amountPaise: amt,
            ratePct: pct,
            commissionPaise: comm,
            vendorPayablePaise: payable,
            ...gatewayIds(paymentsRes.rows, "order", o.id),
            paymentStatus: o.payment_status ?? "unpaid",
            status: o.status
        });
    }

    ledger.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    const settlementRows = Array.from(buckets.values()).sort((a, b) => b.grossPaise - a.grossPaise);
    const totalGrossPaise = bookingsRevenuePaise + ordersRevenuePaise;
    const rateEntries = Object.entries(rateMap).sort(([a], [b]) => a.localeCompare(b));

    return (
        <Shell email={admin.username} role={admin.role} active="payments" title="Payments & Commission Settlements">
            <div className="pay-toolbar">
                <p className="muted pay-flush">
                    Consolidated booking &amp; order revenue, platform commission calculations, vendor payables, and settlement exports.
                </p>
                <a
                    href="/api/admin/payments-csv"
                    className="pay-csv-btn"
                >
                    Download CSV Report
                </a>
                <Link href="/admin/refunds" className="pay-csv-btn">Refund requests</Link>
                <Link href="/admin/payouts" className="pay-csv-btn">Payouts &amp; settlements</Link>
            </div>

            {warnings.map((w) => (
                <p key={w} className="muted pay-note">Note: {w}</p>
            ))}

            <div className="grid pay-grid">
                <div className="card stat">
                    <b>{formatINR(bookingsRevenuePaise)}</b>
                    <span>Bookings Revenue</span>
                    <small className="muted">{bookingsRes.rows.length} bookings</small>
                </div>
                <div className="card stat">
                    <b>{formatINR(ordersRevenuePaise)}</b>
                    <span>Orders Revenue</span>
                    <small className="muted">{ordersRes.rows.length} orders</small>
                </div>
                <div className="card stat">
                    <b>{formatINR(totalGrossPaise)}</b>
                    <span>Total Gross GMV</span>
                    <small className="muted">{paidCount} paid · {unpaidCount} unpaid</small>
                </div>
                <div className="card stat">
                    <b>{formatINR(totalCommissionPaise)}</b>
                    <span>Platform Commission</span>
                    <small className="muted">{usingDbRates ? "DB commission_rules" : "COMMISSION_DEFAULTS"}</small>
                </div>
                <div className="card stat">
                    <b>{formatINR(totalVendorPayablePaise)}</b>
                    <span>Vendor Payable</span>
                    <small className="muted">net after commission</small>
                </div>
                <div className="card stat">
                    <b>{formatINR(refundPaise)}</b>
                    <span>Refunds</span>
                    <small className="muted">{refundCount} refunded records</small>
                </div>
            </div>

            <section className="card pay-card">
                <div className="top pay-top">
                    <strong>Commission Rates by Category</strong>
                    <Link href="/admin/commission-rules">Edit rates →</Link>
                </div>
                <table className="pay-table">
                    <thead>
                        <tr className="pay-head-row">
                            <th>Category</th>
                            <th>Commission %</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rateEntries.map(([cat, pct]) => (
                            <tr key={cat} className="pay-row">
                                <td>{cat}</td>
                                <td>{pct}%</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </section>

            <section className="card pay-card">
                <strong className="pay-strong">Settlement Summary by Category</strong>
                <table className="pay-table">
                    <thead>
                        <tr className="pay-head-row">
                            <th>Category</th>
                            <th>Count</th>
                            <th>Gross</th>
                            <th>Comm %</th>
                            <th>Commission</th>
                            <th>Vendor Payable</th>
                            <th>Refunds</th>
                        </tr>
                    </thead>
                    <tbody>
                        {settlementRows.map((row) => (
                            <tr key={row.category} className="pay-row">
                                <td>{row.category}</td>
                                <td>{row.count}</td>
                                <td>{formatINR(row.grossPaise)}</td>
                                <td>{row.ratePct}%</td>
                                <td>{formatINR(row.commissionPaise)}</td>
                                <td>{formatINR(row.vendorPayablePaise)}</td>
                                <td>{formatINR(row.refundPaise)}</td>
                            </tr>
                        ))}
                        {!settlementRows.length && (
                            <tr>
                                <td colSpan={7} className="muted pay-empty-cell">No bookings or orders recorded yet.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </section>

            <section className="card pay-card-scroll">
                <strong className="pay-strong">Recent Ledger ({Math.min(ledger.length, 100)} of {ledger.length})</strong>
                <table className="pay-table pay-table--compact">
                    <thead>
                        <tr className="pay-head-row">
                            <th>Source</th>
                            <th>Customer</th>
                            <th>Category</th>
                            <th>Item / Puja</th>
                            <th>Amount</th>
                            <th>Comm</th>
                            <th>Payable</th>
                            <th>Payment</th>
                            <th>Gateway ID</th>
                            <th>Date</th>
                        </tr>
                    </thead>
                    <tbody>
                        {ledger.slice(0, 100).map((r) => (
                            <tr key={`${r.source}-${r.id}`} className="pay-row">
                                <td>{r.source}</td>
                                <td>{r.customer}</td>
                                <td>{r.category}</td>
                                <td>{r.item}</td>
                                <td>{formatINR(r.amountPaise)}</td>
                                <td>{formatINR(r.commissionPaise)} ({r.ratePct}%)</td>
                                <td>{formatINR(r.vendorPayablePaise)}</td>
                                <td><span className={`tag ${r.paymentStatus === "paid" ? "confirmed" : r.paymentStatus === "refunded" ? "cancelled" : "new"}`}>{r.paymentStatus}</span></td>
                                <td className="muted">
                                    {r.gatewayPaymentId || "–"}
                                    {r.gatewayOrderId && <small><br />{r.gatewayOrderId}</small>}
                                </td>
                                <td>{new Date(r.createdAt).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}</td>
                            </tr>
                        ))}
                        {!ledger.length && (
                            <tr>
                                <td colSpan={10} className="muted pay-empty-cell pay-empty-cell--compact">No transactions yet.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </section>
        </Shell>
    );
}
