import { requireAdmin } from "@/lib/admin-auth";
import { selectRows } from "@/lib/supabase";
import Shell from "../Shell";
import { deleteVendorService, reviewVendorService, setVendorServiceActive, updateVendorService } from "./actions";

export const dynamic = "force-dynamic";

type VendorService = {
    id: string;
    vendor_id: string;
    name: string;
    category: string;
    price_paise: number;
    descr: string;
    photo_url: string | null;
    time_slots: string[];
    cities: string[];
    approval_status: "pending" | "approved" | "rejected";
    active: boolean;
    created_at: string;
};

const formatINR = (paise: number) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: paise % 100 === 0 ? 0 : 2 }).format(paise / 100);
const dateIN = (iso: string) => new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });

/** Only http(s) and site-relative photo links are shown as links. */
const safePhoto = (url: string | null) => (url && /^(https?:\/\/|\/)/i.test(url.trim()) ? url.trim() : null);

function ServiceForm({ s }: { s: VendorService }) {
    return (
        <form action={updateVendorService} className="rform">
            <input type="hidden" name="id" value={s.id} />
            <label className="field text"><span>Service name *</span><input name="name" required maxLength={200} defaultValue={s.name} /></label>
            <label className="field text"><span>Category *</span><input name="category" required maxLength={60} defaultValue={s.category} /></label>
            <label className="field number"><span>Price (₹) *</span><input name="price_rupees" type="number" min={0} step="any" required defaultValue={(s.price_paise / 100).toString()} /></label>
            <label className="field text"><span>Photo URL</span><input name="photo_url" maxLength={500} defaultValue={s.photo_url ?? ""} /></label>
            <label className="field text"><span>Cities</span><input name="cities" defaultValue={s.cities.join(", ")} /><small className="muted">Comma separated</small></label>
            <label className="field text"><span>Time slots</span><input name="time_slots" defaultValue={s.time_slots.join(", ")} /><small className="muted">Comma separated</small></label>
            <label className="field textarea"><span>Description</span><textarea name="descr" rows={3} maxLength={3000} defaultValue={s.descr} /></label>
            <button type="submit">Save service</button>
        </form>
    );
}

const SERVICE_COLUMNS = "select=id,vendor_id,name,category,price_paise,descr,photo_url,time_slots,cities,approval_status,active,created_at";

type Props = { searchParams: Promise<{ ok?: string; err?: string }> };

export default async function VendorServicesPage({ searchParams }: Props) {
    const admin = await requireAdmin("vendors");
    const { ok, err } = await searchParams;

    const [pending, approved, vendors] = await Promise.all([
        selectRows<VendorService>("service_catalog", `${SERVICE_COLUMNS}&vendor_id=not.is.null&approval_status=eq.pending&order=created_at.asc&limit=300`),
        selectRows<VendorService>("service_catalog", `${SERVICE_COLUMNS}&vendor_id=not.is.null&approval_status=eq.approved&order=name.asc&limit=500`),
        selectRows<{ id: string; name: string }>("vendors", "select=id,name&limit=1000")
    ]);
    const vendorName = new Map(vendors.map((v) => [v.id, v.name]));

    return (
        <Shell email={admin.username} role={admin.role} active="vendor-services" title="Vendor Services" flash={{ ok, err }}>
            <p className="muted">
                Services that vendors add stay hidden until you approve them. Prices, photos and time slots come from the vendor.
            </p>

            <h2 style={{ fontSize: 14, margin: "18px 0 12px", textTransform: "uppercase", letterSpacing: "0.06em" }}>Approval queue ({pending.length})</h2>
            <div className="list">
                {pending.map((s) => {
                    const photo = safePhoto(s.photo_url);
                    return (
                        <article className="card" key={s.id}>
                            <div className="top">
                                <strong>{s.name}</strong>
                                <span style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                                    <span className="tag">{s.category}</span>
                                    <span className="tag new">pending</span>
                                </span>
                            </div>
                            <p>
                                {vendorName.get(s.vendor_id) ?? "Unknown vendor"} · {formatINR(s.price_paise)}
                                {s.cities.length > 0 && ` · ${s.cities.join(", ")}`}
                            </p>
                            {s.descr && <p className="muted">{s.descr}</p>}
                            {s.time_slots.length > 0 && <p className="muted">Time slots: {s.time_slots.join(", ")}</p>}
                            <p className="muted">
                                Submitted {dateIN(s.created_at)}
                                {photo ? (
                                    <>
                                        {" · "}
                                        <a href={photo} target="_blank" rel="noopener noreferrer">View photo ↗</a>
                                    </>
                                ) : (
                                    s.photo_url && " · photo link not shown (invalid)"
                                )}
                            </p>
                            <div className="actions" style={{ flexWrap: "wrap", gap: 8 }}>
                                <form action={reviewVendorService}>
                                    <input type="hidden" name="id" value={s.id} />
                                    <input type="hidden" name="decision" value="approve" />
                                    <button type="submit">Approve &amp; list</button>
                                </form>
                                <form action={reviewVendorService}>
                                    <input type="hidden" name="id" value={s.id} />
                                    <input type="hidden" name="decision" value="reject" />
                                    <button type="submit" className="danger">Reject</button>
                                </form>
                            </div>
                        </article>
                    );
                })}
                {!pending.length && <p className="muted">Nothing waiting for approval.</p>}
            </div>

            <h2 style={{ fontSize: 14, margin: "22px 0 12px", textTransform: "uppercase", letterSpacing: "0.06em" }}>Approved vendor services ({approved.length})</h2>
            <div className="list">
                {approved.map((s) => (
                    <article className="card" key={s.id}>
                        <div className="top">
                            <strong>{s.name}</strong>
                            <span style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                                <span className="tag">{s.category}</span>
                                <span className={`tag ${s.active ? "confirmed" : "cancelled"}`}>{s.active ? "live" : "hidden"}</span>
                            </span>
                        </div>
                        <p className="muted">
                            {vendorName.get(s.vendor_id) ?? "Unknown vendor"} · {formatINR(s.price_paise)}
                        </p>
                        <form action={setVendorServiceActive}>
                            <input type="hidden" name="id" value={s.id} />
                            <input type="hidden" name="active" value={s.active ? "false" : "true"} />
                            <button type="submit" className={s.active ? "ghost" : undefined}>{s.active ? "Hide service" : "Show service"}</button>
                        </form>
                        <details className="card" style={{ marginTop: 10 }}>
                            <summary><strong>Edit service</strong></summary>
                            <ServiceForm s={s} />
                        </details>
                        {admin.role === "super" && (
                            <details className="del">
                                <summary>Delete</summary>
                                <form action={deleteVendorService}>
                                    <input type="hidden" name="id" value={s.id} />
                                    <button type="submit" className="danger">Confirm delete</button>
                                </form>
                            </details>
                        )}
                    </article>
                ))}
                {!approved.length && <p className="muted">No approved vendor services yet.</p>}
            </div>
        </Shell>
    );
}
