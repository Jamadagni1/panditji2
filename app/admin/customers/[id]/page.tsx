import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";
import { selectRows } from "@/lib/supabase";
import Shell from "../../Shell";
import { resolveDeletionRequest, setCustomerBlocked } from "../actions";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Profile = {
    id: string;
    full_name: string | null;
    phone: string | null;
    city: string | null;
    pincode: string | null;
    preferred_lang: string | null;
    blocked: boolean;
    created_at: string;
};

type BookingRow = {
    id: string;
    created_at: string;
    pooja_type: string;
    status: string;
    tracking_stage: string | null;
    amount_paise: number | null;
    payment_status: string | null;
    price_verified: boolean | null;
};

type OrderRow = { id: string; created_at: string; status: string; total_paise: number | null; payment_status: string | null };
type EnquiryRow = { id: string; created_at: string; topic: string; status: string; message: string | null };
type DeletionRow = { id: string; created_at: string; reason: string; status: string };

const formatINR = (paise: number) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: paise % 100 === 0 ? 0 : 2 }).format(paise / 100);
const dateIN = (iso: string) => new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });

type Props = {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ ok?: string; err?: string }>;
};

export default async function CustomerPage({ params, searchParams }: Props) {
    const admin = await requireAdmin("customers");
    const { id } = await params;
    if (!UUID.test(id)) notFound();
    const { ok, err } = await searchParams;

    const [profile] = await selectRows<Profile>(
        "profiles",
        `select=id,full_name,phone,city,pincode,preferred_lang,blocked,created_at&id=eq.${id}&limit=1`
    );
    if (!profile) notFound();

    const [bookings, orders, enquiries, deletions] = await Promise.all([
        selectRows<BookingRow>(
            "bookings",
            `select=id,created_at,pooja_type,status,tracking_stage,amount_paise,payment_status,price_verified&user_id=eq.${id}&order=created_at.desc&limit=200`
        ),
        selectRows<OrderRow>("orders", `select=id,created_at,status,total_paise,payment_status&user_id=eq.${id}&order=created_at.desc&limit=200`),
        selectRows<EnquiryRow>("enquiries", `select=id,created_at,topic,status,message&user_id=eq.${id}&order=created_at.desc&limit=100`),
        selectRows<DeletionRow>("account_deletion_requests", `select=id,created_at,reason,status&user_id=eq.${id}&order=created_at.desc&limit=20`)
    ]);

    return (
        <Shell email={admin.username} role={admin.role} active="customers" title={profile.full_name || "Customer profile"} flash={{ ok, err }}>
            <section className="card">
                <p>
                    {profile.phone && (
                        <>
                            <a href={`tel:${profile.phone}`}>{profile.phone}</a> ·{" "}
                            <a href={`https://wa.me/${profile.phone.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
                        </>
                    )}
                </p>
                <p className="muted">
                    {[profile.city, profile.pincode, profile.preferred_lang && `language ${profile.preferred_lang}`, `joined ${dateIN(profile.created_at)}`]
                        .filter(Boolean)
                        .join(" · ")}
                </p>
                <p>
                    {profile.blocked ? <span className="tag cancelled">blocked</span> : <span className="tag confirmed">active</span>}
                </p>
                <form action={setCustomerBlocked}>
                    <input type="hidden" name="id" value={profile.id} />
                    <input type="hidden" name="blocked" value={profile.blocked ? "false" : "true"} />
                    <button type="submit" className={profile.blocked ? undefined : "danger"}>
                        {profile.blocked ? "Unblock account" : "Block account"}
                    </button>
                </form>
            </section>

            <h2 style={{ fontSize: 14, margin: "22px 0 12px", textTransform: "uppercase", letterSpacing: "0.06em" }}>Account deletion</h2>
            <div className="list">
                {deletions.map((d) => (
                    <article className="card" key={d.id}>
                        <p>
                            <span className={`tag ${d.status === "pending" ? "new" : d.status === "rejected" ? "cancelled" : "confirmed"}`}>{d.status}</span>{" "}
                            requested {dateIN(d.created_at)}
                        </p>
                        {d.reason && <p className="muted">Reason: {d.reason}</p>}
                        {d.status === "pending" && (
                            <div className="actions" style={{ flexWrap: "wrap", gap: 8 }}>
                                <form action={resolveDeletionRequest}>
                                    <input type="hidden" name="id" value={d.id} />
                                    <input type="hidden" name="outcome" value="approved" />
                                    <button type="submit" className="danger">Approve (erased after 30 days)</button>
                                </form>
                                <form action={resolveDeletionRequest}>
                                    <input type="hidden" name="id" value={d.id} />
                                    <input type="hidden" name="outcome" value="rejected" />
                                    <button type="submit" className="ghost">Reject request</button>
                                </form>
                            </div>
                        )}
                    </article>
                ))}
                {!deletions.length && <p className="muted">No deletion requests.</p>}
            </div>

            <h2 style={{ fontSize: 14, margin: "22px 0 12px", textTransform: "uppercase", letterSpacing: "0.06em" }}>Booking history</h2>
            <div className="list">
                {bookings.map((b) => (
                    <article className="card" key={b.id}>
                        <p>
                            <strong>{b.pooja_type}</strong>{" "}
                            <span className={`tag ${b.status}`}>{b.status}</span>{" "}
                            {b.tracking_stage && <span className="tag">{b.tracking_stage}</span>}
                        </p>
                        <p className="muted">
                            {dateIN(b.created_at)} · {b.amount_paise != null ? formatINR(b.amount_paise) : "no amount"}
                            {b.price_verified && " · price verified"} · payment {b.payment_status ?? "unpaid"}
                        </p>
                    </article>
                ))}
                {!bookings.length && <p className="muted">No bookings.</p>}
            </div>

            <h2 style={{ fontSize: 14, margin: "22px 0 12px", textTransform: "uppercase", letterSpacing: "0.06em" }}>Orders</h2>
            <div className="list">
                {orders.map((o) => (
                    <article className="card" key={o.id}>
                        <p>
                            <strong>Order {o.id.slice(0, 8)}</strong> <span className={`tag ${o.status}`}>{o.status}</span>
                        </p>
                        <p className="muted">
                            {dateIN(o.created_at)} · {formatINR(Math.max(0, o.total_paise ?? 0))} · payment {o.payment_status ?? "unpaid"}
                        </p>
                    </article>
                ))}
                {!orders.length && <p className="muted">No orders.</p>}
            </div>

            <h2 style={{ fontSize: 14, margin: "22px 0 12px", textTransform: "uppercase", letterSpacing: "0.06em" }}>Enquiries &amp; complaints</h2>
            <div className="list">
                {enquiries.map((e) => (
                    <article className="card" key={e.id}>
                        <p>
                            <strong>{e.topic}</strong> <span className={`tag ${e.status}`}>{e.status}</span>
                        </p>
                        {e.message && <p className="muted">{e.message}</p>}
                        <p className="muted">{dateIN(e.created_at)}</p>
                    </article>
                ))}
                {!enquiries.length && <p className="muted">No enquiries.</p>}
            </div>
        </Shell>
    );
}
