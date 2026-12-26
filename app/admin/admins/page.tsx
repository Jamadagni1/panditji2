import { ADMIN_ROLES, requireAdmin } from "@/lib/admin-auth";
import { selectRows } from "@/lib/supabase";
import Shell from "../Shell";
import { changeAdminRole, createAdminUser, deleteAdminUser } from "./actions";

export const dynamic = "force-dynamic";

type AdminUser = { username: string; role: string; created_at: string };

const dateIN = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" });

type Props = { searchParams: Promise<{ ok?: string; err?: string }> };

export default async function AdminUsersPage({ searchParams }: Props) {
    const admin = await requireAdmin("admins");
    const { ok, err } = await searchParams;
    const users = await selectRows<AdminUser>("admin_users", "select=username,role,created_at&order=created_at.asc&limit=200");

    return (
        <Shell email={admin.username} role={admin.role} active="admins" title="Admin Users" flash={{ ok, err }}>
            <p className="muted">
                Roles: super (everything), manager (catalogue, vendors, content), support (customers, bookings), finance (payments, refunds, payouts).
                You cannot change or delete your own account.
            </p>

            <details className="card">
                <summary><strong>+ Add admin user</strong></summary>
                <form action={createAdminUser} className="rform">
                    <label className="field text">
                        <span>Id</span>
                        <input name="username" required maxLength={100} autoComplete="off" />
                    </label>
                    <label className="field text">
                        <span>Temporary password (12+ characters)</span>
                        <input name="password" type="password" required minLength={12} maxLength={200} autoComplete="new-password" />
                    </label>
                    <label className="field select">
                        <span>Role</span>
                        <select name="role" defaultValue="support">
                            {ADMIN_ROLES.map((r) => (
                                <option key={r} value={r}>{r}</option>
                            ))}
                        </select>
                    </label>
                    <button type="submit">Create</button>
                </form>
            </details>

            <div className="list">
                {users.map((u) => {
                    const self = u.username === admin.username;
                    return (
                        <article className="card" key={u.username}>
                            <div className="top">
                                <strong>{u.username}{self && " (you)"}</strong>
                                <span className="tag">{u.role}</span>
                            </div>
                            <p className="muted">Added {dateIN(u.created_at)}</p>
                            {!self && (
                                <div className="actions" style={{ flexWrap: "wrap", gap: 8 }}>
                                    <form action={changeAdminRole} className="edit">
                                        <input type="hidden" name="username" value={u.username} />
                                        <select name="role" defaultValue={u.role}>
                                            {ADMIN_ROLES.map((r) => (
                                                <option key={r} value={r}>{r}</option>
                                            ))}
                                        </select>
                                        <button type="submit">Change role</button>
                                    </form>
                                    <form action={deleteAdminUser}>
                                        <input type="hidden" name="username" value={u.username} />
                                        <button type="submit" className="danger">Delete</button>
                                    </form>
                                </div>
                            )}
                        </article>
                    );
                })}
            </div>
        </Shell>
    );
}
