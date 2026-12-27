import { requireAdmin } from "@/lib/admin-auth";
import { selectRows } from "@/lib/supabase";
import { deleteBooking, updateBooking } from "../actions";
import { approveReschedule, rejectReschedule, setVideoLink } from "./actions";
import Shell from "../Shell";
import { STATUSES } from "../statuses";

const BOOKING_KINDS = ["home", "pandit", "online_puja", "kundli", "event", "pilgrimage", "astrology", "course", "yoga"] as const;
type BookingKind = (typeof BOOKING_KINDS)[number];

const KIND_LABELS: Record<BookingKind, string> = {
    home: "Home",
    pandit: "Pandit",
    online_puja: "Online Puja",
    kundli: "Kundli",
    event: "Event",
    pilgrimage: "Pilgrimage",
    astrology: "Astrology",
    course: "Course",
    yoga: "Yoga"
};

const TRACKING_STAGES = [
    ["requested", "1. Booking Requested"],
    ["payment_confirmed", "2. Payment Confirmed"],
    ["provider_assigned", "3. Provider Assigned"],
    ["accepted", "4. Accepted"],
    ["scheduled", "5. Service Scheduled"],
    ["completed", "6. Service Completed"],
    ["cancelled", "7. Cancelled / Refund"]
] as const;

type PanditOption = { id: string; name: string; city: string | null };

const formatRupees = (paise: number) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: paise % 100 === 0 ? 0 : 2
    }).format(paise / 100);

type Booking = {
    id: string;
    created_at: string;
    full_name: string;
    phone: string;
    pooja_type: string;
    address: string;
    pooja_date: string | null;
    lang: string;
    status: (typeof STATUSES)[number];
    notes: string | null;
    booking_kind?: BookingKind | null;
    city?: string | null;
    time_slot?: string | null;
    preferred_language?: string | null;
    samagri_needed?: boolean | null;
    special_instructions?: string | null;
    devotee_name?: string | null;
    gotra?: string | null;
    sankalp_details?: string | null;
    prasad_needed?: boolean | null;
    amount_paise?: number | null;
    payment_status?: string | null;
    pandit_id?: string | null;
    vendor_id?: string | null;
    listing_id?: string | null;
    tracking_stage?: string | null;
    price_verified?: boolean | null;
    customer_timezone?: string | null;
    video_link?: string | null;
    reference?: string | null;
};

type ChangeRequest = {
    id: string;
    requested_date: string;
    requested_time_slot: string | null;
    note: string | null;
    booking: { full_name: string; phone: string; pooja_type: string; pooja_date: string | null; time_slot: string | null } | null;
};

type Props = { searchParams: Promise<{ status?: string; kind?: string; q?: string; ok?: string; err?: string }> };

export const dynamic = "force-dynamic";

export default async function AdminPage({ searchParams }: Props) {
    const { status, kind, q, ok, err } = await searchParams;

    const admin = await requireAdmin("bookings");

    const query = new URLSearchParams({ select: "*", order: "created_at.desc", limit: "500" });
    if (status && (STATUSES as readonly string[]).includes(status)) query.set("status", `eq.${status}`);
    if (kind && (BOOKING_KINDS as readonly string[]).includes(kind)) query.set("booking_kind", `eq.${kind}`);
    // strip PostgREST filter syntax characters so the search term cannot alter the filter
    const term = (q ?? "").replace(/[^\p{L}\p{N} +@.-]/gu, "").slice(0, 50);
    if (term) query.set("or", `(full_name.ilike.*${term}*,phone.ilike.*${term}*,pooja_type.ilike.*${term}*)`);

    let bookings: Booking[] = [];
    let pandits: PanditOption[] = [];
    let failure = "";
    try {
        bookings = await selectRows<Booking>("bookings", query.toString());
    } catch (e) {
        failure = e instanceof Error ? e.message : "load failed";
    }
    try {
        pandits = await selectRows<PanditOption>("pandits", "select=id,name,city&active=eq.true&order=name.asc&limit=500");
    } catch {
        pandits = [];
    }
    let vendors: { id: string; name: string; city: string }[] = [];
    try {
        vendors = await selectRows<{ id: string; name: string; city: string }>("vendors", "select=id,name,city&status=eq.approved&order=name.asc&limit=500");
    } catch {
        vendors = [];
    }
    // The table is created by a migration; if it is missing, the list is hidden instead of breaking the page.
    let changeRequests: ChangeRequest[] = [];
    let changeUnavailable = false;
    try {
        changeRequests = await selectRows<ChangeRequest>(
            "booking_change_requests",
            "select=id,requested_date,requested_time_slot,note,booking:bookings(full_name,phone,pooja_type,pooja_date,time_slot)&status=eq.pending&order=created_at.asc&limit=200"
        );
    } catch (e) {
        changeUnavailable = true;
        console.error("booking_change_requests unavailable", e);
    }
    const panditNames = new Map(pandits.map((p) => [p.id, p.city ? `${p.name} (${p.city})` : p.name]));

    const counts = Object.fromEntries(STATUSES.map((s) => [s, bookings.filter((b) => b.status === s).length]));

    return (
        <Shell email={admin.username} role={admin.role} active="bookings" title="Bookings" flash={{ ok, err }}>
            <form className="filters" method="get">
                <input name="q" defaultValue={term} placeholder="Search name, phone, pooja" />
                <select name="kind" defaultValue={kind ?? ""}>
                    <option value="">All types</option>
                    {BOOKING_KINDS.map((k) => (
                        <option key={k} value={k}>{KIND_LABELS[k]}</option>
                    ))}
                </select>
                <select name="status" defaultValue={status ?? ""}>
                    <option value="">All statuses</option>
                    {STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                    ))}
                </select>
                <button type="submit">Filter</button>
                <a href={`/api/admin/bookings-csv?${new URLSearchParams({ ...(kind ? { kind } : {}), ...(status ? { status } : {}) }).toString()}`}>Export CSV</a>
            </form>

            <p className="muted">
                {bookings.length} shown{!status && ` · ${STATUSES.map((s) => `${counts[s]} ${s}`).join(" · ")}`}
            </p>
            {failure && <p className="err">{failure}</p>}

            {!changeUnavailable && (
                <section className="card" aria-labelledby="reschedule-heading">
                    <h3 id="reschedule-heading">Pending reschedule requests ({changeRequests.length})</h3>
                    {changeRequests.map((r) => (
                        <article className="card" key={r.id}>
                            <div className="top">
                                <strong>{r.booking?.full_name ?? "Booking"}</strong>
                                <span className="tag">{r.booking?.pooja_type ?? ""}</span>
                            </div>
                            <p>
                                Current: {r.booking?.pooja_date ?? "not set"}
                                {r.booking?.time_slot ? ` · ${r.booking.time_slot}` : ""} → Requested: {r.requested_date}
                                {r.requested_time_slot ? ` · ${r.requested_time_slot}` : ""}
                            </p>
                            {r.booking && (
                                <p>
                                    <a href={`tel:${r.booking.phone}`}>{r.booking.phone}</a>
                                </p>
                            )}
                            {r.note && <p className="muted">Note: {r.note}</p>}
                            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                                <form action={approveReschedule}>
                                    <input type="hidden" name="id" value={r.id} />
                                    <button type="submit">Approve</button>
                                </form>
                                <form action={rejectReschedule}>
                                    <input type="hidden" name="id" value={r.id} />
                                    <button type="submit" className="danger">Reject</button>
                                </form>
                            </div>
                        </article>
                    ))}
                    {!changeRequests.length && <p className="muted">No pending requests.</p>}
                </section>
            )}

            <div className="list">
                {bookings.map((b) => {
                    const kindKey: BookingKind = b.booking_kind && b.booking_kind in KIND_LABELS ? b.booking_kind : "home";
                    const details = [
                        b.city && `City: ${b.city}`,
                        b.time_slot && `Slot: ${b.time_slot}`,
                        b.preferred_language && `Language: ${b.preferred_language}`,
                        b.samagri_needed != null && `Samagri: ${b.samagri_needed ? "Yes" : "No"}`,
                        b.devotee_name && `Devotee: ${b.devotee_name}`,
                        b.gotra && `Gotra: ${b.gotra}`,
                        b.prasad_needed != null && `Prasad: ${b.prasad_needed ? "Yes" : "No"}`,
                        b.amount_paise != null && `Amount: ${formatRupees(b.amount_paise)}`,
                        b.payment_status && `Payment: ${b.payment_status}`,
                        b.pandit_id && `Pandit: ${panditNames.get(b.pandit_id) ?? b.pandit_id.slice(0, 8)}`,
                        b.listing_id && `Listing: ${b.listing_id.slice(0, 8)}`,
                        b.tracking_stage && `Stage: ${b.tracking_stage}`,
                        b.reference && `Ref: ${b.reference}`,
                        b.customer_timezone && `Customer timezone: ${b.customer_timezone}`
                    ].filter(Boolean) as string[];

                    return (
                        <article className="card" key={b.id}>
                            <div className="top">
                                <strong>{b.full_name}</strong>
                                <span style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                                    <span className="tag">{KIND_LABELS[kindKey]}</span>
                                    <span className={`tag ${b.status}`}>{b.status}</span>
                                    {b.price_verified && <span className="tag confirmed">price verified</span>}
                                </span>
                            </div>
                            <p>
                                <a href={`tel:${b.phone}`}>{b.phone}</a> ·{" "}
                                <a href={`https://wa.me/${b.phone.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
                            </p>
                            <p>{b.pooja_type}{b.pooja_date && ` · ${b.pooja_date}`}</p>
                            {details.length > 0 && <p className="muted">{details.join(" · ")}</p>}
                            {b.sankalp_details && <p className="muted">Sankalp: {b.sankalp_details}</p>}
                            {b.special_instructions && <p className="muted">Instructions: {b.special_instructions}</p>}
                            {b.address && <p className="muted">{b.address}</p>}
                            <p className="muted">
                                {new Date(b.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} · lang {b.lang}
                            </p>
                            <form action={updateBooking} className="edit" style={{ flexWrap: "wrap" }}>
                                <input type="hidden" name="id" value={b.id} />
                                <select name="status" defaultValue={b.status}>
                                    {STATUSES.map((s) => (
                                        <option key={s} value={s}>{s}</option>
                                    ))}
                                </select>
                                <select name="tracking_stage" defaultValue={b.tracking_stage ?? "requested"}>
                                    {TRACKING_STAGES.map(([val, label]) => (
                                        <option key={val} value={val}>{label}</option>
                                    ))}
                                </select>
                                <select name="pandit_id" defaultValue={b.pandit_id ?? ""}>
                                    <option value="">Unassigned pandit</option>
                                    {pandits.map((p) => (
                                        <option key={p.id} value={p.id}>{p.city ? `${p.name} (${p.city})` : p.name}</option>
                                    ))}
                                </select>
                                <select name="vendor_id" defaultValue={b.vendor_id ?? ""}>
                                    <option value="">Unassigned vendor</option>
                                    {vendors.map((v) => (
                                        <option key={v.id} value={v.id}>{v.city ? `${v.name} (${v.city})` : v.name}</option>
                                    ))}
                                </select>
                                <input
                                    name="amount_rupees"
                                    type="number"
                                    min={0}
                                    step="0.01"
                                    placeholder="Amount ₹"
                                    defaultValue={b.amount_paise != null ? String(b.amount_paise / 100) : ""}
                                />
                                <input name="notes" defaultValue={b.notes ?? ""} placeholder="Internal notes" maxLength={2000} />
                                <button type="submit">Save</button>
                            </form>
                            <form action={setVideoLink} className="edit">
                                <input type="hidden" name="id" value={b.id} />
                                <input name="video_link" type="url" defaultValue={b.video_link ?? ""} placeholder="Video call link (https://)" maxLength={500} />
                                <button type="submit">Save video link</button>
                            </form>
                            {admin.role === "super" && (
                                <details className="del">
                                    <summary>Delete</summary>
                                    <form action={deleteBooking}>
                                        <input type="hidden" name="id" value={b.id} />
                                        <button type="submit" className="danger">Confirm delete</button>
                                    </form>
                                </details>
                            )}
                        </article>
                    );
                })}
                {!bookings.length && !failure && <p className="muted">No bookings.</p>}
            </div>
        </Shell>
    );
}
