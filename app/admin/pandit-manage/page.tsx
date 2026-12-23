import Link from "next/link";
import { redirect } from "next/navigation";
import { adminEmail } from "@/lib/admin-auth";
import { selectRows } from "@/lib/supabase";
import Shell from "../Shell";

const STATUSES = ["pending", "approved", "rejected", "suspended"] as const;
type PanditStatus = (typeof STATUSES)[number];

const STATUS_TAG_CLASS: Record<PanditStatus, string> = {
    pending: "new",
    approved: "confirmed",
    rejected: "cancelled",
    suspended: "done"
};

type PanditRow = {
    id: string;
    name: string;
    city: string | null;
    phone: string | null;
    photo_url: string | null;
    approval_status: PanditStatus | null;
    active: boolean;
    user_id: string | null;
};

type Props = {
    searchParams: Promise<{ q?: string; status?: string; ok?: string; err?: string }>;
};

export const dynamic = "force-dynamic";

const statusOf = (p: PanditRow): PanditStatus => p.approval_status ?? "approved";

export default async function AllPanditsPage({ searchParams }: Props) {
    const { q = "", status = "all", ok, err } = await searchParams;

    const email = await adminEmail();
    if (!email) redirect("/admin");

    const query = q.trim().slice(0, 100);
    const activeStatus = status === "all" || (STATUSES as readonly string[]).includes(status) ? status : "all";

    let all: PanditRow[] = [];
    let loadError = "";
    try {
        all = await selectRows<PanditRow>(
            "pandits",
            "select=id,name,city,phone,photo_url,approval_status,active,user_id&order=name.asc&limit=2000"
        );
    } catch (e) {
        loadError = e instanceof Error ? e.message : "Could not load pandits.";
    }

    const counts = Object.fromEntries(STATUSES.map((s) => [s, all.filter((p) => statusOf(p) === s).length]));

    // Search runs in JS, so user input never reaches a PostgREST filter.
    const needle = query.toLowerCase();
    const digits = query.replace(/\D/g, "");
    const rows = all.filter((p) => {
        if (activeStatus !== "all" && statusOf(p) !== activeStatus) return false;
        if (!needle) return true;
        return (
            p.name.toLowerCase().includes(needle) ||
            (p.city ?? "").toLowerCase().includes(needle) ||
            (digits.length > 0 && (p.phone ?? "").replace(/\D/g, "").includes(digits))
        );
    });

    const tabHref = (s: string) => `/admin/pandit-manage?status=${s}${query ? `&q=${encodeURIComponent(query)}` : ""}`;

    return (
        <Shell email={email} active="pandit-manage" title="All Pandits" flash={{ ok, err: err || loadError }}>
            <div className="filters">
                <form method="get" style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                    <input type="search" name="q" defaultValue={query} placeholder="Search name, city or phone" aria-label="Search pandits" />
                    <input type="hidden" name="status" value={activeStatus} />
                    <button type="submit">Search</button>
                    {query && <Link href={tabHref(activeStatus)}>Clear</Link>}
                </form>
                <Link href="/admin/pandit-manage/new" style={{ fontWeight: 700 }}>+ Add pandit</Link>
            </div>

            <p style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {(["all", ...STATUSES] as const).map((s) => {
                    const count = s === "all" ? all.length : counts[s] ?? 0;
                    return (
                        <Link key={s} href={tabHref(s)} className={`tag ${activeStatus === s ? "confirmed" : ""}`}>
                            {s} ({count})
                        </Link>
                    );
                })}
            </p>

            <div className="card">
                <table>
                    <thead>
                        <tr>
                            <th>Photo</th>
                            <th>Name</th>
                            <th>City</th>
                            <th>Phone</th>
                            <th>Status</th>
                            <th>Live</th>
                            <th />
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((p) => (
                            <tr key={p.id}>
                                <td>
                                    {p.photo_url ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img src={p.photo_url} alt="" width={40} height={40} style={{ objectFit: "cover", borderRadius: 8, display: "block" }} />
                                    ) : (
                                        <span className="muted">None</span>
                                    )}
                                </td>
                                <td>
                                    <strong>{p.name}</strong>
                                    {p.user_id && <span className="muted"> · account</span>}
                                </td>
                                <td>{p.city || "-"}</td>
                                <td>{p.phone || "-"}</td>
                                <td><span className={`tag ${STATUS_TAG_CLASS[statusOf(p)]}`}>{statusOf(p)}</span></td>
                                <td><span className="tag">{p.active ? "Live" : "Hidden"}</span></td>
                                <td><Link href={`/admin/pandit-manage/${p.id}`}>Open</Link></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {!rows.length && !loadError && <p className="muted">No pandits match.</p>}
        </Shell>
    );
}
