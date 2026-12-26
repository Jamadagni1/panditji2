import { requireAdmin } from "@/lib/admin-auth";
import { selectRows } from "@/lib/supabase";
import Shell from "../Shell";

export const dynamic = "force-dynamic";

type AuditRow = { id: string; created_at: string; actor: string; action: string; target_type: string; target_id: string };
type LoginRow = { id: string; created_at: string; actor: string; kind: string; success: boolean; ip: string };
type ErrorRow = { id: string; created_at: string; path: string; message: string; digest: string };

const dateIN = (iso: string) => new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });

async function recent<T>(table: string, select: string): Promise<{ rows: T[]; error: string }> {
    try {
        return { rows: await selectRows<T>(table, `select=${select}&order=created_at.desc&limit=200`), error: "" };
    } catch (e) {
        return { rows: [], error: e instanceof Error ? e.message.slice(0, 160) : `${table} unavailable` };
    }
}

export default async function ActivityPage() {
    const admin = await requireAdmin("activity");
    const [audit, logins, errors] = await Promise.all([
        recent<AuditRow>("audit_logs", "id,created_at,actor,action,target_type,target_id"),
        recent<LoginRow>("login_events", "id,created_at,actor,kind,success,ip"),
        recent<ErrorRow>("error_logs", "id,created_at,path,message,digest")
    ]);

    return (
        <Shell email={admin.username} role={admin.role} active="activity" title="Activity">
            <h2 style={{ fontSize: 14, margin: "0 0 12px", textTransform: "uppercase", letterSpacing: "0.06em" }}>Admin actions (audit log)</h2>
            {audit.error && <p className="err">{audit.error}</p>}
            <div className="list">
                {audit.rows.map((r) => (
                    <article className="card" key={r.id}>
                        <p>
                            <strong>{r.action}</strong> · {r.actor}
                        </p>
                        <p className="muted">
                            {dateIN(r.created_at)} · {r.target_type} {r.target_id}
                        </p>
                    </article>
                ))}
                {!audit.rows.length && !audit.error && <p className="muted">No actions recorded yet.</p>}
            </div>

            <h2 style={{ fontSize: 14, margin: "22px 0 12px", textTransform: "uppercase", letterSpacing: "0.06em" }}>Sign-in attempts</h2>
            {logins.error && <p className="err">{logins.error}</p>}
            <div className="list">
                {logins.rows.map((r) => (
                    <article className="card" key={r.id}>
                        <p>
                            <span className={`tag ${r.success ? "confirmed" : "cancelled"}`}>{r.success ? "success" : "failed"}</span>{" "}
                            <strong>{r.actor || "(blank)"}</strong> · {r.kind}
                        </p>
                        <p className="muted">
                            {dateIN(r.created_at)} · IP {r.ip || "unknown"}
                        </p>
                    </article>
                ))}
                {!logins.rows.length && !logins.error && <p className="muted">No sign-in attempts recorded yet.</p>}
            </div>

            <h2 style={{ fontSize: 14, margin: "22px 0 12px", textTransform: "uppercase", letterSpacing: "0.06em" }}>Errors</h2>
            {errors.error && <p className="err">{errors.error}</p>}
            <div className="list">
                {errors.rows.map((r) => (
                    <article className="card" key={r.id}>
                        <p>
                            <strong>{r.path || "(no path)"}</strong>
                            {r.digest && <span className="muted"> · digest {r.digest}</span>}
                        </p>
                        <p className="muted">{r.message}</p>
                        <p className="muted">{dateIN(r.created_at)}</p>
                    </article>
                ))}
                {!errors.rows.length && !errors.error && <p className="muted">No errors recorded.</p>}
            </div>
        </Shell>
    );
}
