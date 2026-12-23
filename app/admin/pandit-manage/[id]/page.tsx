import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { adminEmail } from "@/lib/admin-auth";
import { selectRows } from "@/lib/supabase";
import Shell from "../../Shell";
import PanditForm from "../pandit-form";
import { deletePandit, updatePandit } from "../actions";
import { toFormValues } from "../values";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type PanditRow = Record<string, unknown> & {
    id: string;
    name: string;
    created_at: string;
    user_id: string | null;
    photo_url: string | null;
    approval_status: string | null;
    active: boolean;
};

type ListingRow = {
    id: string;
    title: string;
    kind: "pandit_puja" | "online_puja";
    city: string;
    price_paise: number;
    approval_status: string;
    active: boolean;
};

type Props = {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ ok?: string; err?: string }>;
};

export const dynamic = "force-dynamic";

const formatDate = (iso: unknown) =>
    typeof iso === "string" && iso ? new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : "Not recorded";

const formatRupees = (paise: number) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(paise / 100);

export default async function PanditDetailPage({ params, searchParams }: Props) {
    const { id } = await params;
    const { ok, err } = await searchParams;

    const email = await adminEmail();
    if (!email) redirect("/admin");
    if (!UUID.test(id)) notFound();

    const [pandit] = await selectRows<PanditRow>("pandits", `select=*&id=eq.${id}&limit=1`);
    if (!pandit) notFound();

    let details: Record<string, unknown> | null = null;
    let detailsError = "";
    try {
        const [row] = await selectRows<Record<string, unknown>>("pandit_details", `select=*&pandit_id=eq.${id}&limit=1`);
        details = row ?? null;
    } catch (e) {
        const raw = e instanceof Error ? e.message : "";
        detailsError = /pandit_details/.test(raw)
            ? "The pandit_details table is missing. Run supabase/migrations/20261224000000_pandit_details.sql in the Supabase SQL editor."
            : raw || "Could not load private details.";
    }

    let listings: ListingRow[] = [];
    let listingsError = "";
    try {
        listings = await selectRows<ListingRow>(
            "pandit_listings",
            `select=id,title,kind,city,price_paise,approval_status,active&pandit_id=eq.${id}&order=created_at.desc`
        );
    } catch (e) {
        listingsError = e instanceof Error ? e.message : "Could not load service listings.";
    }

    const status = pandit.approval_status ?? "approved";
    const consentAt = details?.consent_at;

    return (
        <Shell email={email} active="pandit-manage" title={pandit.name} flash={{ ok, err: err || detailsError || listingsError }}>
            <p className="muted">
                <Link href="/admin/pandit-manage">Back to all pandits</Link>
            </p>

            <section className="card">
                <h2>Record</h2>
                <p className="muted">
                    Status: {status} · {pandit.active ? "Live" : "Hidden"} · Registered {formatDate(pandit.created_at)} · Consent given{" "}
                    {formatDate(consentAt)} · Login account: {pandit.user_id ? "linked" : "not linked"}
                </p>
            </section>

            <PanditForm
                action={updatePandit}
                initial={toFormValues(pandit, details)}
                hidden={{ id }}
                photoUrl={pandit.photo_url}
                submitLabel="Save changes"
            />

            <section className="card">
                <h2>Service listings ({listings.length})</h2>
                {listings.length ? (
                    <div className="table-scroll">
                        <table>
                            <thead>
                                <tr>
                                    <th>Title</th>
                                    <th>Kind</th>
                                    <th>City</th>
                                    <th>Price</th>
                                    <th>Status</th>
                                    <th>Live</th>
                                </tr>
                            </thead>
                            <tbody>
                                {listings.map((l) => (
                                    <tr key={l.id}>
                                        <td><strong>{l.title}</strong></td>
                                        <td>{l.kind === "online_puja" ? "Online Puja" : "Pandit Puja"}</td>
                                        <td>{l.city || "-"}</td>
                                        <td>{formatRupees(l.price_paise)}</td>
                                        <td><span className="tag">{l.approval_status}</span></td>
                                        <td><span className="tag">{l.active ? "Live" : "Hidden"}</span></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="muted">No service listings yet.</p>
                )}
                <p>
                    <Link href="/admin/pandit-approvals">Review listings in Pandit Approvals</Link>
                </p>
            </section>

            <section className="card">
                <details className="del">
                    <summary>Delete this pandit</summary>
                    <form action={deletePandit} style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 10, maxWidth: 640 }}>
                        <input type="hidden" name="id" value={id} />
                        <p className="muted">
                            This permanently deletes the profile, private details (bank, ID and notes), and all service listings of this pandit.
                            Bookings are kept, but their link to a pandit or listing is cleared. The pandit&apos;s login account, if any, is NOT deleted
                            and must be removed separately in Supabase Auth.
                        </p>
                        <label className="field bool">
                            <input type="checkbox" name="confirm" required />
                            <span>I understand this cannot be undone.</span>
                        </label>
                        <div>
                            <button type="submit" className="danger">Delete pandit</button>
                        </div>
                    </form>
                </details>
            </section>
        </Shell>
    );
}
