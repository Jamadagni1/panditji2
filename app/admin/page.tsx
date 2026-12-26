import Link from "next/link";
import { canAccess, currentAdmin } from "@/lib/admin-auth";
import { RESOURCES, resourceArea } from "@/lib/admin-resources";
import { COMMISSION_DEFAULTS } from "@/lib/marketplace-data";
import { selectRows } from "@/lib/supabase";
import { loginPassword } from "./actions";
import Shell from "./Shell";
import { loadVendorPerformance, type VendorPerformance } from "./vendor-performance";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ err?: string }> };

type BookingRow = {
    id: string;
    created_at: string;
    status: string;
    booking_kind?: string | null;
    amount_paise?: number | null;
    payment_status?: string | null;
};

type OrderRow = {
    id: string;
    created_at: string;
    status: string;
    total_paise?: number | null;
    payment_status?: string | null;
};

type VendorRow = {
    id: string;
    status?: string | null;
    active?: boolean | null;
};

type CommissionRuleRow = {
    category: string;
    percent: number;
};

const formatINR = (paise: number) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: paise % 100 === 0 ? 0 : 2
    }).format(paise / 100);

async function count(table: string, filter = "", col = "id") {
    try {
        return String((await selectRows(table, `select=${col}&limit=1000${filter}`)).length);
    } catch {
        return "n/a";
    }
}

async function safeSelect<T>(table: string, query: string): Promise<{ rows: T[]; ok: boolean }> {
    try {
        return { rows: await selectRows<T>(table, query), ok: true };
    } catch {
        return { rows: [], ok: false };
    }
}

function commissionPercent(category: string, rules: Record<string, number>): number {
    const key = category.trim().toLowerCase();
    if (key in rules && Number.isFinite(rules[key])) return rules[key];
    if (key === "home" || key === "pandit") return rules.pandit ?? 15;
    if (key === "kundli") return rules.astrology ?? 20;
    if (key === "event") return rules.events ?? 15;
    if (key === "course") return rules.courses ?? 15;
    return 15;
}

export default async function AdminPage({ searchParams }: Props) {
    const { err } = await searchParams;
    const admin = await currentAdmin();

    if (!admin) {
        return (
            <main className="card login">
                <h1>Admin login</h1>
                <form action={loginPassword}>
                    <input name="user" placeholder="Id" autoComplete="username" required autoFocus />
                    <input type="password" name="password" placeholder="Password" autoComplete="current-password" required />
                    <button type="submit">Sign in</button>
                </form>
                {err && <p className="err">{err}</p>}
            </main>
        );
    }

    const [
        bookingsRes,
        ordersRes,
        vendorsRes,
        rulesRes,
        enquiriesCount,
        customersCount,
        performance,
        ...totals
    ] = await Promise.all([
        safeSelect<BookingRow>("bookings", "select=id,created_at,status,booking_kind,amount_paise,payment_status&limit=2000"),
        safeSelect<OrderRow>("orders", "select=id,created_at,status,total_paise,payment_status&limit=2000"),
        safeSelect<VendorRow>("vendors", "select=id,status,active&limit=2000"),
        safeSelect<CommissionRuleRow>("commission_rules", "select=category,percent&limit=200"),
        count("enquiries"),
        count("profiles"),
        loadVendorPerformance().catch((error): VendorPerformance[] => {
            console.error("dashboard vendor performance failed", error);
            return [];
        }),
        ...RESOURCES.map((r) => count(r.table, "", r.pk ?? "id"))
    ]);

    const rateMap: Record<string, number> = { ...(COMMISSION_DEFAULTS as Record<string, number>) };
    for (const rule of rulesRes.rows) {
        const pct = Number(rule.percent);
        if (rule.category && Number.isFinite(pct)) rateMap[rule.category.trim().toLowerCase()] = pct;
    }

    const bookings = bookingsRes.rows;
    const orders = ordersRes.rows;
    const vendors = vendorsRes.rows;

    const pendingBookings = bookings.filter((b) => b.status === "new" || b.status === "confirmed").length;
    const newBookings = bookings.filter((b) => b.status === "new").length;
    const completedBookings = bookings.filter((b) => b.status === "done").length;
    const cancelledBookings = bookings.filter((b) => b.status === "cancelled").length;

    const activeVendors = vendors.filter((v) => v.active === true && v.status === "approved").length;

    const now = new Date();
    const monthPrefix = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;

    let totalGmvPaise = 0;
    let monthlyRevenuePaise = 0;
    let estCommissionPaise = 0;
    let refundPaise = 0;
    let refundCount = 0;

    for (const b of bookings) {
        const amt = Number(b.amount_paise ?? 0);
        if (!Number.isFinite(amt) || amt <= 0) continue;
        if (b.payment_status === "refunded") {
            refundPaise += amt;
            refundCount += 1;
            continue;
        }
        if (b.status === "cancelled") continue;
        totalGmvPaise += amt;
        if (b.created_at?.startsWith(monthPrefix)) monthlyRevenuePaise += amt;
        const pct = commissionPercent(b.booking_kind || "pandit", rateMap);
        estCommissionPaise += Math.round((amt * pct) / 100);
    }

    for (const o of orders) {
        const amt = Number(o.total_paise ?? 0);
        if (!Number.isFinite(amt) || amt <= 0) continue;
        if (o.payment_status === "refunded") {
            refundPaise += amt;
            refundCount += 1;
            continue;
        }
        if (o.status === "cancelled") continue;
        totalGmvPaise += amt;
        if (o.created_at?.startsWith(monthPrefix)) monthlyRevenuePaise += amt;
        const pct = commissionPercent("samagri", rateMap);
        estCommissionPaise += Math.round((amt * pct) / 100);
    }

    const financeAvailable = bookingsRes.ok || ordersRes.ok;

    return (
        <Shell email={admin.username} role={admin.role} active="" title="Dashboard" flash={{ err }}>
            <h2 style={{ fontSize: 14, margin: "0 0 12px", color: "var(--muted, #6B5A50)", textTransform: "uppercase", letterSpacing: "0.06em" }}>Business KPIs</h2>
            <div className="grid" style={{ marginBottom: 22 }}>
                <Link className="card stat" href="/admin/bookings">
                    <b>{bookingsRes.ok ? bookings.length : "n/a"}</b>
                    <span>Total Bookings</span>
                    <small className="muted">
                        {bookingsRes.ok ? `${pendingBookings} pending · ${completedBookings} done · ${cancelledBookings} cancelled` : "table unavailable"}
                    </small>
                </Link>
                {canAccess(admin.role, "customers") && (
                    <Link className="card stat" href="/admin/customers">
                        <b>{customersCount}</b>
                        <span>Total Customers</span>
                        <small className="muted">registered accounts</small>
                    </Link>
                )}
                <Link className="card stat" href="/admin/vendors">
                    <b>{vendorsRes.ok ? vendors.length : "n/a"}</b>
                    <span>Vendors</span>
                    <small className="muted">{vendorsRes.ok ? `${activeVendors} active & approved` : "run migration"}</small>
                </Link>
                <Link className="card stat" href="/admin/enquiries">
                    <b>{enquiriesCount}</b>
                    <span>Total Enquiries</span>
                    <small className="muted">contact &amp; support</small>
                </Link>
                <Link className="card stat" href="/admin/orders">
                    <b>{ordersRes.ok ? orders.length : "n/a"}</b>
                    <span>Total Orders</span>
                    <small className="muted">{ordersRes.ok ? "cart checkouts" : "run migration"}</small>
                </Link>
                {canAccess(admin.role, "payments") && (
                    <Link className="card stat" href="/admin/payments">
                        <b>{financeAvailable ? formatINR(totalGmvPaise) : "n/a"}</b>
                        <span>Total GMV</span>
                        <small className="muted">bookings + orders</small>
                    </Link>
                )}
                {canAccess(admin.role, "payments") && (
                    <Link className="card stat" href="/admin/payments">
                        <b>{financeAvailable ? formatINR(estCommissionPaise) : "n/a"}</b>
                        <span>Est. Platform Commission</span>
                        <small className="muted">{rulesRes.ok && rulesRes.rows.length ? "custom rates" : "default rates"}</small>
                    </Link>
                )}
                {canAccess(admin.role, "payments") && (
                    <Link className="card stat" href="/admin/payments">
                        <b>{financeAvailable ? formatINR(monthlyRevenuePaise) : "n/a"}</b>
                        <span>Monthly Revenue</span>
                        <small className="muted">{monthPrefix}</small>
                    </Link>
                )}
                {canAccess(admin.role, "payments") && (
                    <Link className="card stat" href="/admin/payments">
                        <b>{financeAvailable ? formatINR(refundPaise) : "n/a"}</b>
                        <span>Refunds</span>
                        <small className="muted">{financeAvailable ? `${refundCount} refunded` : "table unavailable"}</small>
                    </Link>
                )}
            </div>

            {canAccess(admin.role, "vendors") && (
                <>
            <h2 style={{ fontSize: 14, margin: "0 0 12px", color: "var(--muted, #6B5A50)", textTransform: "uppercase", letterSpacing: "0.06em" }}>Vendor Performance</h2>
            <div className="card" style={{ marginBottom: 22, overflowX: "auto" }}>
                {performance.length ? (
                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                        <thead>
                            <tr>
                                <th align="left">Vendor</th>
                                <th>Services</th>
                                <th>Open</th>
                                <th>Done</th>
                                <th>Cancelled</th>
                                <th>Rating</th>
                                <th align="left">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {[...performance]
                                .sort((a, b) => b.done - a.done || a.name.localeCompare(b.name))
                                .slice(0, 10)
                                .map((v) => (
                                    <tr key={v.id}>
                                        <td>
                                            <Link href="/admin/vendors">{v.name}</Link>
                                            {v.featured && <span className="tag confirmed"> featured</span>}
                                        </td>
                                        <td align="center">{v.services}</td>
                                        <td align="center">{v.open}</td>
                                        <td align="center">{v.done}</td>
                                        <td align="center">{v.cancelled}</td>
                                        <td align="center">{v.avgRating != null ? `${v.avgRating} (${v.reviews})` : "no reviews"}</td>
                                        <td>{v.status}{v.active ? " · active" : " · inactive"}</td>
                                    </tr>
                                ))}
                        </tbody>
                    </table>
                ) : (
                    <p className="muted">No vendors yet.</p>
                )}
            </div>
                </>
            )}

            <h2 style={{ fontSize: 14, margin: "0 0 12px", color: "var(--muted, #6B5A50)", textTransform: "uppercase", letterSpacing: "0.06em" }}>Quick Links &amp; Content</h2>
            <div className="grid">
                <Link className="card stat" href="/admin/bookings">
                    <b>{bookingsRes.ok ? newBookings : "n/a"}</b>
                    <span>new bookings</span>
                    <small className="muted">{bookingsRes.ok ? `${bookings.length} total` : "n/a"}</small>
                </Link>
                <Link className="card stat" href="/admin/vendors">
                    <b>{vendorsRes.ok ? vendors.filter((v) => v.status === "pending").length : "n/a"}</b>
                    <span>Vendor KYC queue</span>
                </Link>
                {canAccess(admin.role, "payments") && (
                    <Link className="card stat" href="/admin/payments">
                        <b>₹</b>
                        <span>Payments &amp; CSV</span>
                    </Link>
                )}
                {RESOURCES.map((r, i) => canAccess(admin.role, resourceArea(r)) && (
                    <Link key={r.key} className="card stat" href={`/admin/${r.key}`}>
                        <b>{totals[i]}</b>
                        <span>{r.label}</span>
                    </Link>
                ))}
                <Link className="card stat" href="/admin/media">
                    <b>⬆</b>
                    <span>Media uploads</span>
                </Link>
            </div>
        </Shell>
    );
}
