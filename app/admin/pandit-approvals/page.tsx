import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { selectRows } from "@/lib/supabase";
import Shell from "../Shell";
import {
    approveListing,
    approvePandit,
    deleteListingAdmin,
    rejectListing,
    rejectPandit,
    saveListingAdmin,
    suspendPandit,
    toggleListingActive
} from "../pandit-approval-actions";
import ListingFormFields from "./listing-form";

const PANDIT_STATUSES = ["pending", "approved", "rejected", "suspended"] as const;
const LISTING_STATUSES = ["pending", "approved", "rejected"] as const;

type PanditStatus = (typeof PANDIT_STATUSES)[number];
type ListingStatus = (typeof LISTING_STATUSES)[number];

type PanditRow = {
    id: string;
    created_at: string;
    user_id: string | null;
    name: string;
    phone: string | null;
    email: string | null;
    city: string | null;
    languages: string[] | null;
    specialties: string[] | null;
    experience_years: number | null;
    bio: string | null;
    available_slots: string[] | null;
    upi_id: string | null;
    approval_status?: PanditStatus | null;
    rejection_reason?: string | null;
    active: boolean;
};

type ListingRow = {
    id: string;
    created_at: string;
    pandit_id: string;
    kind: "pandit_puja" | "online_puja";
    title: string;
    descr: string;
    city: string;
    temple_slug: string;
    duration: string;
    price_paise: number;
    languages: string[] | null;
    samagri_included: boolean;
    prasad_available: boolean;
    prasad_fee_paise: number;
    includes: string[] | null;
    excludes: string[] | null;
    cancellation_policy: string;
    approval_status: ListingStatus;
    rejection_reason: string | null;
    active: boolean;
    category?: string | null;
    sort_order?: number;
};

type Props = {
    searchParams: Promise<{
        panditStatus?: string;
        listingStatus?: string;
        ok?: string;
        err?: string;
    }>;
};

export const dynamic = "force-dynamic";

const formatRupees = (paise: number) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: paise % 100 === 0 ? 0 : 2
    }).format((paise ?? 0) / 100);

const STATUS_TAG_CLASS: Record<string, string> = {
    pending: "new",
    approved: "confirmed",
    rejected: "cancelled",
    suspended: "done"
};

function filterHref(panditStatus: string, listingStatus: string) {
    const params = new URLSearchParams();
    if (panditStatus) params.set("panditStatus", panditStatus);
    if (listingStatus) params.set("listingStatus", listingStatus);
    const qs = params.toString();
    return qs ? `/admin/pandit-approvals?${qs}` : "/admin/pandit-approvals";
}

export default async function PanditApprovalsPage({ searchParams }: Props) {
    const { panditStatus = "pending", listingStatus = "pending", ok, err } = await searchParams;

    const admin = await requireAdmin("vendors");

    const activePanditFilter =
        panditStatus === "all" || (PANDIT_STATUSES as readonly string[]).includes(panditStatus)
            ? panditStatus
            : "pending";
    const activeListingFilter =
        listingStatus === "all" || (LISTING_STATUSES as readonly string[]).includes(listingStatus)
            ? listingStatus
            : "pending";

    let allPandits: PanditRow[] = [];
    let allListings: ListingRow[] = [];
    let panditError = "";
    let listingError = "";

    try {
        allPandits = await selectRows<PanditRow>("pandits", "select=*&order=created_at.desc&limit=500");
    } catch (e) {
        panditError = e instanceof Error ? e.message : "Could not load pandits.";
    }

    try {
        allListings = await selectRows<ListingRow>("pandit_listings", "select=*&order=created_at.desc&limit=500");
    } catch (e) {
        listingError = e instanceof Error ? e.message : "Could not load service listings.";
    }

    const panditById = new Map(allPandits.map((p) => [p.id, p]));
    const panditOptions = allPandits.map((p) => ({ id: p.id, name: p.name }));

    const panditCounts = Object.fromEntries(
        PANDIT_STATUSES.map((s) => [s, allPandits.filter((p) => (p.approval_status ?? "approved") === s).length])
    );
    const listingCounts = Object.fromEntries(
        LISTING_STATUSES.map((s) => [s, allListings.filter((l) => l.approval_status === s).length])
    );

    const visiblePandits =
        activePanditFilter === "all"
            ? allPandits
            : allPandits.filter((p) => (p.approval_status ?? "approved") === activePanditFilter);

    const visibleListings =
        activeListingFilter === "all"
            ? allListings
            : allListings.filter((l) => l.approval_status === activeListingFilter);

    return (
        <Shell
            email={admin.username} role={admin.role}
            active="pandit-approvals"
            title="Pandit Approvals"
            flash={{ ok, err }}
        >
            {/* ---------------- Section 1: Pandit Profile Approvals ---------------- */}
            <section style={{ marginBottom: 32 }}>
                <div className="top" style={{ alignItems: "center", flexWrap: "wrap", marginBottom: 8 }}>
                    <h2 style={{ margin: 0, fontSize: 18 }}>Pandit Profile Approvals</h2>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        {([...PANDIT_STATUSES, "all"] as const).map((s) => {
                            const selected = activePanditFilter === s;
                            const count = s === "all" ? allPandits.length : panditCounts[s] ?? 0;
                            return (
                                <Link
                                    key={s}
                                    href={filterHref(s, activeListingFilter)}
                                    className="tag"
                                    style={{
                                        textDecoration: "none",
                                        color: selected ? "#FFFFFF" : "var(--text-secondary, #4D3B31)",
                                        background: selected ? "var(--primary, #C2410C)" : "var(--surface-2, #FFF1E0)",
                                        border: selected ? "1px solid var(--primary, #C2410C)" : "1px solid var(--border, #E8D9C5)",
                                        fontWeight: selected ? 600 : 500
                                    }}
                                >
                                    {s} ({count})
                                </Link>
                            );
                        })}
                    </div>
                </div>

                {panditError && <p className="err">{panditError}</p>}

                <div className="list">
                    {visiblePandits.map((p) => {
                        const status = p.approval_status ?? "approved";
                        const digits = (p.phone ?? "").replace(/\D/g, "");
                        return (
                            <article className="card" key={p.id}>
                                <div className="top" style={{ alignItems: "center", flexWrap: "wrap" }}>
                                    <div>
                                        <strong>{p.name}</strong>
                                        {p.city && <span className="muted"> · {p.city}</span>}
                                    </div>
                                    <span style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                                        <span className={`tag ${STATUS_TAG_CLASS[status] ?? ""}`}>{status}</span>
                                        <span className="tag">{p.active ? "Live" : "Hidden"}</span>
                                        <Link href={`/admin/pandit-manage/${p.id}`}>Full details</Link>
                                    </span>
                                </div>

                                <p className="muted">
                                    {p.phone ? (
                                        <>
                                            <a href={`tel:${p.phone}`}>{p.phone}</a>
                                            {digits && (
                                                <>
                                                    {" · "}
                                                    <a href={`https://wa.me/${digits}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
                                                </>
                                            )}
                                        </>
                                    ) : (
                                        "No phone"
                                    )}
                                    {p.email && <> · <a href={`mailto:${p.email}`}>{p.email}</a></>}
                                    {p.experience_years != null && <> · {p.experience_years} yrs exp</>}
                                    {p.upi_id && <> · UPI: {p.upi_id}</>}
                                </p>

                                {(p.languages?.length ?? 0) > 0 && (
                                    <p className="muted">Languages: {p.languages!.join(", ")}</p>
                                )}
                                {(p.specialties?.length ?? 0) > 0 && (
                                    <p className="muted">Specialties: {p.specialties!.join(", ")}</p>
                                )}
                                {(p.available_slots?.length ?? 0) > 0 && (
                                    <p className="muted">Slots: {p.available_slots!.join(", ")}</p>
                                )}
                                {p.bio && <p>{p.bio}</p>}
                                {p.rejection_reason && (
                                    <p className="err">Reason: {p.rejection_reason}</p>
                                )}
                                <p className="muted">
                                    Submitted {new Date(p.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                                    {p.user_id && ` · Account linked`}
                                </p>

                                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 10 }}>
                                    {status !== "approved" && (
                                        <form action={approvePandit}>
                                            <input type="hidden" name="id" value={p.id} />
                                            <button type="submit">Approve &amp; Go Live</button>
                                        </form>
                                    )}
                                    {status !== "rejected" && (
                                        <form action={rejectPandit} style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                                            <input type="hidden" name="id" value={p.id} />
                                            <input name="reason" placeholder="Rejection reason (optional)" maxLength={500} />
                                            <button type="submit" className="danger" style={{ marginTop: 0 }}>Reject</button>
                                        </form>
                                    )}
                                    {status !== "suspended" && (
                                        <form action={suspendPandit} style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                                            <input type="hidden" name="id" value={p.id} />
                                            <input name="reason" placeholder="Suspension reason (optional)" maxLength={500} />
                                            <button type="submit" className="ghost">Suspend</button>
                                        </form>
                                    )}
                                </div>
                            </article>
                        );
                    })}
                    {!visiblePandits.length && !panditError && (
                        <p className="muted">No pandit profiles in &ldquo;{activePanditFilter}&rdquo;.</p>
                    )}
                </div>
            </section>

            {/* ---------------- Section 2: Pandit Service Listing Approvals ---------------- */}
            <section>
                <div className="top" style={{ alignItems: "center", flexWrap: "wrap", marginBottom: 8 }}>
                    <h2 style={{ margin: 0, fontSize: 18 }}>Pandit Service Listing Approvals</h2>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        {([...LISTING_STATUSES, "all"] as const).map((s) => {
                            const selected = activeListingFilter === s;
                            const count = s === "all" ? allListings.length : listingCounts[s] ?? 0;
                            return (
                                <Link
                                    key={s}
                                    href={filterHref(activePanditFilter, s)}
                                    className="tag"
                                    style={{
                                        textDecoration: "none",
                                        color: selected ? "#FFFFFF" : "var(--text-secondary, #4D3B31)",
                                        background: selected ? "var(--primary, #C2410C)" : "var(--surface-2, #FFF1E0)",
                                        border: selected ? "1px solid var(--primary, #C2410C)" : "1px solid var(--border, #E8D9C5)",
                                        fontWeight: selected ? 600 : 500
                                    }}
                                >
                                    {s} ({count})
                                </Link>
                            );
                        })}
                    </div>
                </div>

                {listingError && (
                    <p className="err">
                        {listingError} (Run migration <code>20261220000200_pandit_portal.sql</code> if the table is missing.)
                    </p>
                )}

                <details className="card" style={{ marginBottom: 16 }}>
                    <summary>Add a puja listing directly (live only if Publish is ticked)</summary>
                    <ListingFormFields action={saveListingAdmin} pandits={panditOptions} submitLabel="Create listing" />
                </details>

                <div className="list">
                    {visibleListings.map((l) => {
                        const pandit = panditById.get(l.pandit_id);
                        const kindLabel = l.kind === "online_puja" ? "Online Puja" : "Pandit Puja";
                        const panditLive = pandit && (pandit.approval_status ?? "approved") === "approved" && pandit.active;

                        return (
                            <article className="card" key={l.id}>
                                <div className="top" style={{ alignItems: "center", flexWrap: "wrap" }}>
                                    <div>
                                        <strong>{l.title}</strong>
                                        <span className="muted"> · {formatRupees(l.price_paise)}</span>
                                    </div>
                                    <span style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                                        <span className="tag">{kindLabel}</span>
                                        <span className={`tag ${STATUS_TAG_CLASS[l.approval_status] ?? ""}`}>{l.approval_status}</span>
                                        <span className="tag">{l.active ? "Live" : "Hidden"}</span>
                                    </span>
                                </div>

                                <p className="muted">
                                    Pandit: {pandit?.name ?? l.pandit_id}
                                    {!panditLive && " (not live yet — approve pandit too)"}
                                    {l.city && ` · City: ${l.city}`}
                                    {l.temple_slug && ` · Temple: ${l.temple_slug}`}
                                    {l.duration && ` · Duration: ${l.duration}`}
                                </p>

                                <p className="muted">
                                    Samagri: {l.samagri_included ? "Included" : "Not included"}
                                    {" · "}
                                    Prasad: {l.prasad_available ? `Available (${formatRupees(l.prasad_fee_paise)})` : "Not available"}
                                    {(l.languages?.length ?? 0) > 0 && ` · Languages: ${l.languages!.join(", ")}`}
                                </p>

                                {l.descr && <p>{l.descr}</p>}
                                {(l.includes?.length ?? 0) > 0 && (
                                    <p className="muted">Includes: {l.includes!.join(" · ")}</p>
                                )}
                                {(l.excludes?.length ?? 0) > 0 && (
                                    <p className="muted">Excludes: {l.excludes!.join(" · ")}</p>
                                )}
                                {l.cancellation_policy && (
                                    <p className="muted">Cancellation: {l.cancellation_policy}</p>
                                )}
                                {l.rejection_reason && (
                                    <p className="err">Reason: {l.rejection_reason}</p>
                                )}
                                <p className="muted">
                                    Submitted {new Date(l.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                                </p>

                                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 10 }}>
                                    {l.approval_status !== "approved" && (
                                        <form action={approveListing}>
                                            <input type="hidden" name="id" value={l.id} />
                                            <button type="submit">Approve &amp; Publish Live</button>
                                        </form>
                                    )}
                                    {l.approval_status === "approved" && (
                                        <form action={toggleListingActive}>
                                            <input type="hidden" name="id" value={l.id} />
                                            <input type="hidden" name="active" value={l.active ? "false" : "true"} />
                                            <button type="submit" className="ghost">
                                                {l.active ? "Unpublish" : "Publish Live"}
                                            </button>
                                        </form>
                                    )}
                                    {l.approval_status !== "rejected" && (
                                        <form action={rejectListing} style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                                            <input type="hidden" name="id" value={l.id} />
                                            <input name="reason" placeholder="Rejection reason (optional)" maxLength={500} />
                                            <button type="submit" className="danger" style={{ marginTop: 0 }}>Reject</button>
                                        </form>
                                    )}
                                </div>
                                <details style={{ marginTop: 12 }}>
                                    <summary>Edit or delete listing</summary>
                                    <ListingFormFields action={saveListingAdmin} pandits={panditOptions} listing={l} submitLabel="Save listing" />
                                    <form action={deleteListingAdmin} style={{ marginTop: 10 }}>
                                        <input type="hidden" name="id" value={l.id} />
                                        <button type="submit" className="danger" style={{ marginTop: 0 }}>Delete listing</button>
                                    </form>
                                </details>
                            </article>
                        );
                    })}
                    {!visibleListings.length && !listingError && (
                        <p className="muted">No service listings in &ldquo;{activeListingFilter}&rdquo;.</p>
                    )}
                </div>
            </section>
        </Shell>
    );
}
