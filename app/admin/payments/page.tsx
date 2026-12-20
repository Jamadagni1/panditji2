import Link from "next/link";
import { redirect } from "next/navigation";
import { adminEmail } from "@/lib/admin-auth";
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
    const email = await adminEmail();
    if (!email) redirect("/admin");

    const [rulesRes, bookingsRes, ordersRes] = await Promise.all([
        safeSelect<CommissionRuleRow>("commission_rules", "select=id,category,percent&order=category.asc&limit=200"),
        safeSelect<BookingRow>(
            "bookings",
            "select=id,created_at,full_name,phone,pooja_type,status,booking_kind,amount_paise,payment_status&order=created_at.desc&limit=1000"
        ),
        safeSelect<OrderRow>(
            "orders",
            "select=id,created_at,full_name,phone,status,total_paise,payment_status,coupon_code&order=created_at.desc&limit=1000"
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
            paymentStatus: o.payment_status ?? "unpaid",
            status: o.status
        });
    }

    ledger.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    const settlementRows = Array.from(buckets.values()).sort((a, b) => b.grossPaise - a.grossPaise);
    const totalGrossPaise = bookingsRevenuePaise + ordersRevenuePaise;
    const rateEntries = Object.entries(rateMap).sort(([a], [b]) => a.localeCompare(b));

    return (
        <Shell email={email} active="payments" title="Payments & Commission Settlements">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
                <p className="muted" style={{ margin: 0 }}>
                    Consolidated booking &amp; order revenue, platform commission calculations, vendor payables, and settlement exports.
                </p>
                <a
                    href="/api/admin/payments-csv"
                    style={{
                        background: "var(--primary, #C2410C)",
                        color: "#FFFFFF",
                        textDecoration: "none",
                        borderRadius: 8,
                        padding: "9px 16px",
                        fontWeight: 600,
                        whiteSpace: "nowrap"
                    }}
                >
                    Download CSV Report
                </a>
            </div>

            {warnings.map((w) => (
                <p key={w} className="muted" style={{ margin: "4px 0" }}>Note: {w}</p>
            ))}

            <div className="grid" style={{ margin: "16px 0 22px" }}>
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

            <section className="card" style={{ overflowX: "auto", marginBottom: 16 }}>
                <div className="top" style={{ marginBottom: 10, alignItems: "center" }}>
                    <strong>Commission Rates by Category</strong>
                    <Link href="/admin/commission-rules">Edit rates →</Link>
                </div>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                    <thead>
                        <tr style={{ textAlign: "left", borderBottom: "1px solid var(--border, #E8D9C5)", color: "var(--muted, #6B5A50)" }}>
                            <th style={{ padding: "8px 10px" }}>Category</th>
                            <th style={{ padding: "8px 10px" }}>Commission %</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rateEntries.map(([cat, pct]) => (
                            <tr key={cat} style={{ borderBottom: "1px solid var(--border, #E8D9C5)" }}>
                                <td style={{ padding: "8px 10px" }}>{cat}</td>
                                <td style={{ padding: "8px 10px" }}>{pct}%</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </section>

            <section className="card" style={{ overflowX: "auto", marginBottom: 16 }}>
                <strong style={{ display: "block", marginBottom: 10 }}>Settlement Summary by Category</strong>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                    <thead>
                        <tr style={{ textAlign: "left", borderBottom: "1px solid var(--border, #E8D9C5)", color: "var(--muted, #6B5A50)" }}>
                            <th style={{ padding: "8px 10px" }}>Category</th>
                            <th style={{ padding: "8px 10px" }}>Count</th>
                            <th style={{ padding: "8px 10px" }}>Gross</th>
                            <th style={{ padding: "8px 10px" }}>Comm %</th>
                            <th style={{ padding: "8px 10px" }}>Commission</th>
                            <th style={{ padding: "8px 10px" }}>Vendor Payable</th>
                            <th style={{ padding: "8px 10px" }}>Refunds</th>
                        </tr>
                    </thead>
                    <tbody>
                        {settlementRows.map((row) => (
                            <tr key={row.category} style={{ borderBottom: "1px solid var(--border, #E8D9C5)" }}>
                                <td style={{ padding: "8px 10px" }}>{row.category}</td>
                                <td style={{ padding: "8px 10px" }}>{row.count}</td>
                                <td style={{ padding: "8px 10px" }}>{formatINR(row.grossPaise)}</td>
                                <td style={{ padding: "8px 10px" }}>{row.ratePct}%</td>
                                <td style={{ padding: "8px 10px" }}>{formatINR(row.commissionPaise)}</td>
                                <td style={{ padding: "8px 10px" }}>{formatINR(row.vendorPayablePaise)}</td>
                                <td style={{ padding: "8px 10px" }}>{formatINR(row.refundPaise)}</td>
                            </tr>
                        ))}
                        {!settlementRows.length && (
                            <tr>
                                <td colSpan={7} className="muted" style={{ padding: "12px 10px" }}>No bookings or orders recorded yet.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </section>

            <section className="card" style={{ overflowX: "auto" }}>
                <strong style={{ display: "block", marginBottom: 10 }}>Recent Ledger ({Math.min(ledger.length, 100)} of {ledger.length})</strong>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                    <thead>
                        <tr style={{ textAlign: "left", borderBottom: "1px solid var(--border, #E8D9C5)", color: "var(--muted, #6B5A50)" }}>
                            <th style={{ padding: "8px" }}>Source</th>
                            <th style={{ padding: "8px" }}>Customer</th>
                            <th style={{ padding: "8px" }}>Category</th>
                            <th style={{ padding: "8px" }}>Item / Puja</th>
                            <th style={{ padding: "8px" }}>Amount</th>
                            <th style={{ padding: "8px" }}>Comm</th>
                            <th style={{ padding: "8px" }}>Payable</th>
                            <th style={{ padding: "8px" }}>Payment</th>
                            <th style={{ padding: "8px" }}>Date</th>
                        </tr>
                    </thead>
                    <tbody>
                        {ledger.slice(0, 100).map((r) => (
                            <tr key={`${r.source}-${r.id}`} style={{ borderBottom: "1px solid var(--border, #E8D9C5)" }}>
                                <td style={{ padding: "8px" }}>{r.source}</td>
                                <td style={{ padding: "8px" }}>{r.customer}</td>
                                <td style={{ padding: "8px" }}>{r.category}</td>
                                <td style={{ padding: "8px" }}>{r.item}</td>
                                <td style={{ padding: "8px" }}>{formatINR(r.amountPaise)}</td>
                                <td style={{ padding: "8px" }}>{formatINR(r.commissionPaise)} ({r.ratePct}%)</td>
                                <td style={{ padding: "8px" }}>{formatINR(r.vendorPayablePaise)}</td>
                                <td style={{ padding: "8px" }}><span className={`tag ${r.paymentStatus === "paid" ? "confirmed" : r.paymentStatus === "refunded" ? "cancelled" : "new"}`}>{r.paymentStatus}</span></td>
                                <td style={{ padding: "8px" }}>{new Date(r.createdAt).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}</td>
                            </tr>
                        ))}
                        {!ledger.length && (
                            <tr>
                                <td colSpan={9} className="muted" style={{ padding: "12px 8px" }}>No transactions yet.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </section>
        </Shell>
    );
}
