import { requireAdmin } from "@/lib/admin-auth";
import { selectRows } from "@/lib/supabase";
import Shell from "../Shell";
import { approveVendor, deleteVendor, rejectVendor, saveVendorProfile, suspendVendor, toggleVendorFeatured } from "../vendor-actions";
import { loadVendorPerformance, type VendorPerformance } from "../vendor-performance";

export const dynamic = "force-dynamic";

const VENDOR_STATUSES = ["pending", "approved", "rejected", "suspended"] as const;
type VendorStatus = (typeof VENDOR_STATUSES)[number];

const STATUS_TAG_CLASS: Record<VendorStatus, string> = {
    pending: "new",
    approved: "confirmed",
    rejected: "cancelled",
    suspended: "done"
};

type Vendor = {
    id: string;
    created_at: string;
    name: string;
    phone: string;
    email: string | null;
    address: string | null;
    city: string | null;
    pincode: string | null;
    category: string | null;
    experience_years: number | null;
    languages: string[] | null;
    service_area: string | null;
    kyc_doc_url: string | null;
    bank_account_name: string | null;
    bank_ifsc: string | null;
    bank_account_last4: string | null;
    status: VendorStatus;
    rating: number | null;
    active: boolean;
    bio: string | null;
    featured: boolean;
};

type Props = { searchParams: Promise<{ status?: string; q?: string; ok?: string; err?: string }> };

function VendorForm({ v }: { v?: Vendor }) {
    return (
        <form action={saveVendorProfile} className="rform">
            <input type="hidden" name="id" value={v?.id ?? ""} />
            <label className="field text"><span>Name *</span><input name="name" required maxLength={150} defaultValue={v?.name ?? ""} /></label>
            <label className="field text"><span>Phone *</span><input name="phone" required maxLength={20} defaultValue={v?.phone ?? ""} /></label>
            <label className="field text"><span>Email</span><input name="email" type="email" maxLength={200} defaultValue={v?.email ?? ""} /></label>
            <label className="field text"><span>Category *</span><input name="category" required maxLength={80} defaultValue={v?.category ?? ""} /></label>
            <label className="field number"><span>Years of experience</span><input name="experience_years" type="number" min={0} max={80} step={1} defaultValue={v?.experience_years ?? ""} /></label>
            <label className="field text"><span>Languages</span><input name="languages" defaultValue={v?.languages?.join(", ") ?? ""} /><small className="muted">Comma separated</small></label>
            <label className="field text"><span>City</span><input name="city" maxLength={100} defaultValue={v?.city ?? ""} /></label>
            <label className="field text"><span>PIN code</span><input name="pincode" maxLength={12} defaultValue={v?.pincode ?? ""} /></label>
            <label className="field text"><span>Service area</span><input name="service_area" maxLength={300} defaultValue={v?.service_area ?? ""} /></label>
            <label className="field text"><span>Address</span><input name="address" maxLength={500} defaultValue={v?.address ?? ""} /></label>
            <label className="field textarea"><span>Bio</span><textarea name="bio" rows={3} maxLength={2000} defaultValue={v?.bio ?? ""} /></label>
            <button type="submit">{v ? "Save profile" : "Add vendor"}</button>
        </form>
    );
}

function safeDocUrl(url: string | null): string | null {
    if (!url) return null;
    const trimmed = url.trim();
    if (/^(https?:\/\/|\/)/i.test(trimmed)) return trimmed;
    return null;
}

export default async function AdminVendorsPage({ searchParams }: Props) {
    const admin = await requireAdmin("vendors");

    const { status, q, ok, err } = await searchParams;
    const activeStatus = status && (VENDOR_STATUSES as readonly string[]).includes(status) ? status : "";
    const term = (q ?? "").replace(/[^\p{L}\p{N} +@.-]/gu, "").slice(0, 50);

    const query = new URLSearchParams({ select: "*", order: "created_at.desc", limit: "500" });
    if (activeStatus) query.set("status", `eq.${activeStatus}`);
    if (term) query.set("or", `(name.ilike.*${term}*,phone.ilike.*${term}*,email.ilike.*${term}*,city.ilike.*${term}*,category.ilike.*${term}*)`);

    let vendors: Vendor[] = [];
    let failure = "";
    try {
        vendors = await selectRows<Vendor>("vendors", query.toString());
    } catch (e) {
        failure = e instanceof Error ? e.message.slice(0, 300) : "Could not load vendors table (run migration 20261220000100_marketplace_full.sql).";
    }

    let performance: VendorPerformance[] = [];
    try {
        performance = await loadVendorPerformance();
    } catch (error) {
        console.error("vendor performance failed", error);
    }
    const perfById = new Map(performance.map((p) => [p.id, p]));

    const counts = Object.fromEntries(VENDOR_STATUSES.map((s) => [s, vendors.filter((v) => v.status === s).length]));

    return (
        <Shell email={admin.username} role={admin.role} active="vendors" title="Vendor KYC Management" flash={{ ok, err: err ?? failure }}>
            <p className="muted">
                Review partner registrations, KYC document links, and bank summaries. Only approved &amp; active vendors appear on the public marketplace.
            </p>

            <form className="filters" method="get">
                <input name="q" defaultValue={term} placeholder="Search name, phone, email, city, category" />
                <select name="status" defaultValue={activeStatus}>
                    <option value="">All statuses</option>
                    {VENDOR_STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                    ))}
                </select>
                <button type="submit">Filter</button>
            </form>

            <details className="card">
                <summary><strong>+ Add vendor</strong></summary>
                <VendorForm />
            </details>

            <p className="muted">
                {vendors.length} shown{!activeStatus && ` · ${VENDOR_STATUSES.map((s) => `${counts[s]} ${s}`).join(" · ")}`}
            </p>

            <div className="list">
                {vendors.map((v) => {
                    const docUrl = safeDocUrl(v.kyc_doc_url);
                    const hasBank = v.bank_account_name || v.bank_ifsc || v.bank_account_last4;
                    const perf = perfById.get(v.id);
                    return (
                        <article className="card" key={v.id}>
                            <div className="top">
                                <strong>{v.name}</strong>
                                <span style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                                    {v.category && <span className="tag">{v.category}</span>}
                                    <span className={`tag ${STATUS_TAG_CLASS[v.status] ?? ""}`}>{v.status}</span>
                                    <span className={`tag ${v.active ? "confirmed" : "cancelled"}`}>{v.active ? "active" : "inactive"}</span>
                                    {v.featured && <span className="tag confirmed">featured</span>}
                                </span>
                            </div>

                            <p>
                                <a href={`tel:${v.phone}`}>{v.phone}</a>
                                {" · "}
                                <a href={`https://wa.me/${v.phone.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
                                {v.email && <> · <a href={`mailto:${v.email}`}>{v.email}</a></>}
                            </p>

                            <p className="muted">
                                {[
                                    v.city && `City: ${v.city}`,
                                    v.pincode && `PIN: ${v.pincode}`,
                                    v.service_area && `Service area: ${v.service_area}`,
                                    v.experience_years != null && `Exp: ${v.experience_years} yrs`,
                                    v.rating != null && v.rating > 0 && `Rating: ${v.rating}`
                                ].filter(Boolean).join(" · ")}
                            </p>

                            {v.languages && v.languages.length > 0 && (
                                <p className="muted">Languages: {v.languages.join(", ")}</p>
                            )}
                            {v.address && <p className="muted">Address: {v.address}</p>}
                            {v.bio && <p>{v.bio}</p>}

                            <p className="muted">
                                <strong>KYC Doc:</strong>{" "}
                                {docUrl ? (
                                    <a href={docUrl} target="_blank" rel="noopener noreferrer">Open KYC document ↗</a>
                                ) : v.kyc_doc_url ? (
                                    <span>{v.kyc_doc_url} (unlinked)</span>
                                ) : (
                                    <span>Not submitted</span>
                                )}
                            </p>

                            <p className="muted">
                                <strong>Bank Info:</strong>{" "}
                                {hasBank
                                    ? [
                                        v.bank_account_name,
                                        v.bank_ifsc && `IFSC: ${v.bank_ifsc}`,
                                        v.bank_account_last4 && `A/C •••• ${v.bank_account_last4}`
                                    ].filter(Boolean).join(" · ")
                                    : "Not submitted"}
                            </p>

                            {perf && (
                                <p className="muted">
                                    <strong>Performance:</strong> {perf.services} services · {perf.open} open · {perf.done} done · {perf.cancelled} cancelled ·{" "}
                                    {perf.avgRating != null ? `${perf.avgRating} avg (${perf.reviews} reviews)` : "no reviews yet"}
                                </p>
                            )}

                            <p className="muted">
                                Registered {new Date(v.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} · ID {v.id}
                            </p>

                            <div className="actions" style={{ flexWrap: "wrap", gap: 8, marginTop: 10 }}>
                                {v.status !== "approved" && (
                                    <form action={approveVendor}>
                                        <input type="hidden" name="id" value={v.id} />
                                        <button type="submit">Approve &amp; Activate</button>
                                    </form>
                                )}
                                {v.status !== "rejected" && (
                                    <form action={rejectVendor}>
                                        <input type="hidden" name="id" value={v.id} />
                                        <button type="submit" className="danger" style={{ marginTop: 0 }}>Reject</button>
                                    </form>
                                )}
                                {v.status !== "suspended" && (
                                    <form action={suspendVendor}>
                                        <input type="hidden" name="id" value={v.id} />
                                        <button type="submit" className="ghost">Suspend</button>
                                    </form>
                                )}
                                <form action={toggleVendorFeatured}>
                                    <input type="hidden" name="id" value={v.id} />
                                    <input type="hidden" name="featured" value={v.featured ? "false" : "true"} />
                                    <button type="submit" className="ghost">{v.featured ? "Remove featured" : "Mark featured"}</button>
                                </form>
                            </div>

                            <details className="card" style={{ marginTop: 10 }}>
                                <summary><strong>Edit profile</strong></summary>
                                <VendorForm v={v} />
                            </details>

                            {admin.role === "super" && (
                                <details className="del">
                                    <summary>Delete</summary>
                                    <form action={deleteVendor}>
                                        <input type="hidden" name="id" value={v.id} />
                                        <button type="submit" className="danger">Confirm delete (also removes this vendor&apos;s services)</button>
                                    </form>
                                </details>
                            )}
                        </article>
                    );
                })}
                {!vendors.length && !failure && <p className="muted">No vendors found.</p>}
            </div>
        </Shell>
    );
}
