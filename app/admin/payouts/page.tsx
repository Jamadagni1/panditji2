import { requireAdmin } from "@/lib/admin-auth";
import { selectRows } from "@/lib/supabase";
import Shell from "../Shell";
import { createSettlements, markPayoutPaid } from "./actions";

export const dynamic = "force-dynamic";

type Payout = {
    id: string;
    created_at: string;
    vendor_id: string;
    amount_paise: number;
    commission_paise: number;
    booking_ids: string[];
    status: "pending" | "paid";
    reference: string;
    paid_at: string | null;
};

const formatINR = (paise: number) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: paise % 100 === 0 ? 0 : 2 }).format(paise / 100);
const dateIN = (iso: string) => new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });

type Props = { searchParams: Promise<{ ok?: string; err?: string }> };

export default async function PayoutsPage({ searchParams }: Props) {
    const admin = await requireAdmin("payments");
    const { ok, err } = await searchParams;

    const [payouts, vendors] = await Promise.all([
        selectRows<Payout>("payouts", "select=id,created_at,vendor_id,amount_paise,commission_paise,booking_ids,status,reference,paid_at&order=created_at.desc&limit=500"),
        selectRows<{ id: string; name: string }>("vendors", "select=id,name&limit=1000")
    ]);
    const vendorName = new Map(vendors.map((v) => [v.id, v.name]));

    const pending = payouts.filter((p) => p.status === "pending");
    const pendingTotal = pending.reduce((sum, p) => sum + p.amount_paise, 0);
    const paidTotal = payouts.filter((p) => p.status === "paid").reduce((sum, p) => sum + p.amount_paise, 0);

    return (
        <Shell email={admin.username} role={admin.role} active="payouts" title="Payouts & Settlements" flash={{ ok, err }}>
            <div className="grid">
                <div className="card stat">
                    <b>{formatINR(pendingTotal)}</b>
                    <span>Vendor payable (pending)</span>
                    <small className="muted">{pending.length} pending payout(s)</small>
                </div>
                <div className="card stat">
                    <b>{formatINR(paidTotal)}</b>
                    <span>Paid to vendors</span>
                    <small className="muted">{payouts.length - pending.length} paid payout(s)</small>
                </div>
            </div>

            <section className="card" style={{ margin: "18px 0" }}>
                <form action={createSettlements}>
                    <button type="submit">Create settlements for completed, paid bookings</button>
                </form>
                <p className="muted">
                    Makes one pending payout per vendor from paid bookings that are done or completed and not in any payout yet. Each booking is settled once.
                    Commission comes from commission_rules by service category.
                </p>
            </section>

            <div className="list">
                {payouts.map((p) => (
                    <article className="card" key={p.id}>
                        <div className="top">
                            <strong>{vendorName.get(p.vendor_id) ?? p.vendor_id.slice(0, 8)}</strong>
                            <span className={`tag ${p.status === "paid" ? "done" : "new"}`}>{p.status}</span>
                        </div>
                        <p>
                            Payable {formatINR(p.amount_paise)} · commission {formatINR(p.commission_paise)} · {p.booking_ids.length} booking(s)
                        </p>
                        <p className="muted">
                            Created {dateIN(p.created_at)}
                            {p.status === "paid" && p.paid_at && ` · paid ${dateIN(p.paid_at)} · reference ${p.reference}`}
                        </p>
                        {p.status === "pending" && (
                            <form action={markPayoutPaid} className="edit">
                                <input type="hidden" name="id" value={p.id} />
                                <input name="reference" placeholder="Bank / UPI reference" required maxLength={200} />
                                <button type="submit">Mark paid</button>
                            </form>
                        )}
                    </article>
                ))}
                {!payouts.length && <p className="muted">No payouts yet.</p>}
            </div>
        </Shell>
    );
}
