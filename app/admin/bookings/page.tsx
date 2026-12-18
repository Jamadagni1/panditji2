import { adminEmail } from "@/lib/admin-auth";
import { selectRows } from "@/lib/supabase";
import { redirect } from "next/navigation";
import { deleteBooking, updateBooking } from "../actions";
import Shell from "../Shell";
import { STATUSES } from "../statuses";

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
};

type Props = { searchParams: Promise<{ status?: string; q?: string }> };

export const dynamic = "force-dynamic";

export default async function AdminPage({ searchParams }: Props) {
    const { status, q } = await searchParams;

    const email = await adminEmail();
    if (!email) redirect("/admin");

    const query = new URLSearchParams({ select: "*", order: "created_at.desc", limit: "500" });
    if (status && (STATUSES as readonly string[]).includes(status)) query.set("status", `eq.${status}`);
    // strip PostgREST filter syntax characters so the search term cannot alter the filter
    const term = (q ?? "").replace(/[^\p{L}\p{N} +@.-]/gu, "").slice(0, 50);
    if (term) query.set("or", `(full_name.ilike.*${term}*,phone.ilike.*${term}*,pooja_type.ilike.*${term}*)`);

    let bookings: Booking[] = [];
    let failure = "";
    try {
        bookings = await selectRows<Booking>("bookings", query.toString());
    } catch (e) {
        failure = e instanceof Error ? e.message : "load failed";
    }

    const counts = Object.fromEntries(STATUSES.map((s) => [s, bookings.filter((b) => b.status === s).length]));

    return (
        <Shell email={email} active="bookings" title="Bookings">
            <form className="filters" method="get">
                <input name="q" defaultValue={term} placeholder="Search name, phone, pooja" />
                <select name="status" defaultValue={status ?? ""}>
                    <option value="">All statuses</option>
                    {STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                    ))}
                </select>
                <button type="submit">Filter</button>
            </form>

            <p className="muted">
                {bookings.length} shown{!status && ` · ${STATUSES.map((s) => `${counts[s]} ${s}`).join(" · ")}`}
            </p>
            {failure && <p className="err">{failure}</p>}

            <div className="list">
                {bookings.map((b) => (
                    <article className="card" key={b.id}>
                        <div className="top">
                            <strong>{b.full_name}</strong>
                            <span className={`tag ${b.status}`}>{b.status}</span>
                        </div>
                        <p>
                            <a href={`tel:${b.phone}`}>{b.phone}</a> ·{" "}
                            <a href={`https://wa.me/${b.phone.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
                        </p>
                        <p>{b.pooja_type}{b.pooja_date && ` · ${b.pooja_date}`}</p>
                        <p className="muted">{b.address}</p>
                        <p className="muted">
                            {new Date(b.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} · lang {b.lang}
                        </p>
                        <form action={updateBooking} className="edit">
                            <input type="hidden" name="id" value={b.id} />
                            <select name="status" defaultValue={b.status}>
                                {STATUSES.map((s) => (
                                    <option key={s} value={s}>{s}</option>
                                ))}
                            </select>
                            <input name="notes" defaultValue={b.notes ?? ""} placeholder="Internal notes" maxLength={2000} />
                            <button type="submit">Save</button>
                        </form>
                        <form action={deleteBooking}>
                            <input type="hidden" name="id" value={b.id} />
                            <button type="submit" className="danger">Delete</button>
                        </form>
                    </article>
                ))}
                {!bookings.length && !failure && <p className="muted">No bookings.</p>}
            </div>
        </Shell>
    );
}
