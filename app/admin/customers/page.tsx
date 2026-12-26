import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { selectRows } from "@/lib/supabase";
import Shell from "../Shell";

export const dynamic = "force-dynamic";

type Customer = {
    id: string;
    full_name: string | null;
    phone: string | null;
    city: string | null;
    pincode: string | null;
    blocked: boolean;
    created_at: string;
};

type Deletion = {
    id: string;
    created_at: string;
    user_id: string | null;
    phone: string | null;
    email: string | null;
    reason: string;
};

type Props = { searchParams: Promise<{ q?: string; blocked?: string; ok?: string; err?: string }> };

const dateIN = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" });

export default async function CustomersPage({ searchParams }: Props) {
    const admin = await requireAdmin("customers");
    const { q, blocked, ok, err } = await searchParams;
    const term = (q ?? "").replace(/[^\p{L}\p{N} +@.-]/gu, "").slice(0, 50);
    const onlyBlocked = blocked === "1";

    const query = new URLSearchParams({ select: "id,full_name,phone,city,pincode,blocked,created_at", order: "created_at.desc", limit: "500" });
    if (term) query.set("or", `(full_name.ilike.*${term}*,phone.ilike.*${term}*,city.ilike.*${term}*)`);
    if (onlyBlocked) query.set("blocked", "eq.true");

    let customers: Customer[] = [];
    let deletions: Deletion[] = [];
    let failure = "";
    try {
        [customers, deletions] = await Promise.all([
            selectRows<Customer>("profiles", query.toString()),
            selectRows<Deletion>("account_deletion_requests", "select=id,created_at,user_id,phone,email,reason&status=eq.pending&order=created_at.asc&limit=200")
        ]);
    } catch (e) {
        failure = e instanceof Error ? e.message.slice(0, 300) : "Could not load customers.";
    }

    return (
        <Shell email={admin.username} role={admin.role} active="customers" title="Customers" flash={{ ok, err: err ?? failure }}>
            <form className="filters" method="get">
                <input name="q" defaultValue={term} placeholder="Search name, phone, city" />
                <select name="blocked" defaultValue={onlyBlocked ? "1" : ""}>
                    <option value="">All accounts</option>
                    <option value="1">Blocked only</option>
                </select>
                <button type="submit">Filter</button>
            </form>

            <p className="muted">
                {customers.length} shown · {deletions.length} pending account deletion request(s)
            </p>

            <div className="list">
                {customers.map((c) => (
                    <article className="card" key={c.id}>
                        <div className="top">
                            <strong>{c.full_name || "(no name)"}</strong>
                            <span style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                                {c.blocked && <span className="tag cancelled">blocked</span>}
                            </span>
                        </div>
                        <p className="muted">
                            {[c.phone, c.city, c.pincode, `joined ${dateIN(c.created_at)}`].filter(Boolean).join(" · ")}
                        </p>
                        <p>
                            <Link href={`/admin/customers/${c.id}`}>Open profile, bookings &amp; orders →</Link>
                        </p>
                    </article>
                ))}
                {!customers.length && !failure && <p className="muted">No customers found.</p>}
            </div>

            {deletions.length > 0 && (
                <>
                    <h2 style={{ fontSize: 14, margin: "22px 0 12px", textTransform: "uppercase", letterSpacing: "0.06em" }}>Pending account deletion requests</h2>
                    <div className="list">
                        {deletions.map((d) => (
                            <article className="card" key={d.id}>
                                <p>
                                    <strong>{d.phone || d.email || "Unknown contact"}</strong> · requested {dateIN(d.created_at)}
                                </p>
                                {d.reason && <p className="muted">Reason: {d.reason}</p>}
                                {d.user_id ? (
                                    <p>
                                        <Link href={`/admin/customers/${d.user_id}`}>Open profile to decide →</Link>
                                    </p>
                                ) : (
                                    <p className="muted">No linked account.</p>
                                )}
                            </article>
                        ))}
                    </div>
                </>
            )}
        </Shell>
    );
}
