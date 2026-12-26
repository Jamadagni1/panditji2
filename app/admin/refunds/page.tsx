import { requireAdmin } from "@/lib/admin-auth";
import { selectRows } from "@/lib/supabase";
import Shell from "../Shell";
import { decideRefund } from "./actions";

export const dynamic = "force-dynamic";

type RefundRow = {
    id: string;
    created_at: string;
    target_type: "booking" | "order";
    target_id: string;
    reason: string;
    status: "requested" | "approved" | "rejected" | "refunded";
    admin_note: string;
};

type Target = { id: string; full_name: string; phone: string; label: string; amount_paise: number; payment_status: string | null };
type PaymentRow = { target_type: string; target_id: string; gateway_order_id: string; gateway_payment_id: string | null; status: string };

const formatINR = (paise: number) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: paise % 100 === 0 ? 0 : 2 }).format(paise / 100);
const dateIN = (iso: string) => new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });

const STATUS_TAG: Record<RefundRow["status"], string> = { requested: "new", approved: "confirmed", rejected: "cancelled", refunded: "done" };

type Props = { searchParams: Promise<{ ok?: string; err?: string }> };

export default async function RefundsPage({ searchParams }: Props) {
    const admin = await requireAdmin("payments");
    const { ok, err } = await searchParams;

    const refunds = await selectRows<RefundRow>(
        "refund_requests",
        "select=id,created_at,target_type,target_id,reason,status,admin_note&order=created_at.desc&limit=300"
    );
    const bookingIds = refunds.filter((r) => r.target_type === "booking").map((r) => r.target_id);
    const orderIds = refunds.filter((r) => r.target_type === "order").map((r) => r.target_id);
    const allIds = [...bookingIds, ...orderIds];

    const [bookings, orders, payments] = await Promise.all([
        bookingIds.length
            ? selectRows<{ id: string; full_name: string; phone: string; pooja_type: string; amount_paise: number | null; payment_status: string | null }>(
                  "bookings",
                  `select=id,full_name,phone,pooja_type,amount_paise,payment_status&id=in.(${bookingIds.join(",")})`
              )
            : Promise.resolve([]),
        orderIds.length
            ? selectRows<{ id: string; full_name: string; phone: string; total_paise: number | null; payment_status: string | null }>(
                  "orders",
                  `select=id,full_name,phone,total_paise,payment_status&id=in.(${orderIds.join(",")})`
              )
            : Promise.resolve([]),
        allIds.length
            ? selectRows<PaymentRow>("payments", `select=target_type,target_id,gateway_order_id,gateway_payment_id,status&target_id=in.(${allIds.join(",")})`)
            : Promise.resolve([])
    ]);

    const targets = new Map<string, Target>();
    for (const b of bookings) {
        targets.set(b.id, { id: b.id, full_name: b.full_name, phone: b.phone, label: b.pooja_type, amount_paise: b.amount_paise ?? 0, payment_status: b.payment_status });
    }
    for (const o of orders) {
        targets.set(o.id, { id: o.id, full_name: o.full_name, phone: o.phone, label: "Marketplace order", amount_paise: o.total_paise ?? 0, payment_status: o.payment_status });
    }

    return (
        <Shell email={admin.username} role={admin.role} active="refunds" title="Refund Requests" flash={{ ok, err }}>
            <p className="muted">
                Approve or reject a request, then mark it refunded once the money has gone back through the payment gateway. Marking refunded sets the booking or order to refunded.
            </p>
            <p className="muted">{refunds.length} request(s)</p>

            <div className="list">
                {refunds.map((r) => {
                    const t = targets.get(r.target_id);
                    const pays = payments.filter((p) => p.target_id === r.target_id && p.target_type === r.target_type);
                    return (
                        <article className="card" key={r.id}>
                            <div className="top">
                                <strong>{t?.full_name ?? "Unknown customer"}</strong>
                                <span style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                                    <span className="tag">{r.target_type}</span>
                                    <span className={`tag ${STATUS_TAG[r.status]}`}>{r.status}</span>
                                </span>
                            </div>
                            <p>
                                {t?.label ?? "Target not found"}
                                {t && ` · ${formatINR(t.amount_paise)} · payment ${t.payment_status ?? "unpaid"}`}
                            </p>
                            {t?.phone && <p className="muted">{t.phone}</p>}
                            {r.reason && <p className="muted">Reason: {r.reason}</p>}
                            {r.admin_note && <p className="muted">Note: {r.admin_note}</p>}
                            {pays.length > 0 && (
                                <p className="muted">
                                    Gateway: {pays.map((p) => `${p.gateway_payment_id ?? "no payment id"} (order ${p.gateway_order_id}, ${p.status})`).join("; ")}
                                </p>
                            )}
                            <p className="muted">{dateIN(r.created_at)}</p>

                            {r.status === "requested" && (
                                <div className="actions" style={{ flexWrap: "wrap", gap: 8 }}>
                                    <form action={decideRefund} className="edit">
                                        <input type="hidden" name="id" value={r.id} />
                                        <input type="hidden" name="decision" value="approve" />
                                        <input name="note" placeholder="Note (optional)" maxLength={1000} />
                                        <button type="submit">Approve</button>
                                    </form>
                                    <form action={decideRefund} className="edit">
                                        <input type="hidden" name="id" value={r.id} />
                                        <input type="hidden" name="decision" value="reject" />
                                        <input name="note" placeholder="Reason for rejection" maxLength={1000} />
                                        <button type="submit" className="danger">Reject</button>
                                    </form>
                                </div>
                            )}
                            {r.status === "approved" && (
                                <form action={decideRefund} className="edit">
                                    <input type="hidden" name="id" value={r.id} />
                                    <input type="hidden" name="decision" value="refunded" />
                                    <input name="note" placeholder="Gateway refund reference" maxLength={1000} />
                                    <button type="submit">Mark refunded</button>
                                </form>
                            )}
                        </article>
                    );
                })}
                {!refunds.length && <p className="muted">No refund requests.</p>}
            </div>
        </Shell>
    );
}
