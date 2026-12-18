import Link from "next/link";
import { adminEmail } from "@/lib/admin-auth";
import { RESOURCES } from "@/lib/admin-resources";
import { selectRows } from "@/lib/supabase";
import { loginPassword } from "./actions";
import Shell from "./Shell";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ err?: string }> };

async function count(table: string, filter = "", col = "id") {
    try {
        return String((await selectRows(table, `select=${col}&limit=1000${filter}`)).length);
    } catch {
        return "n/a";
    }
}

export default async function AdminPage({ searchParams }: Props) {
    const { err } = await searchParams;
    const email = await adminEmail();

    if (!email) {
        return (
            <main className="card login">
                <h1>Admin login</h1>
                <form action={loginPassword}>
                    <input name="user" placeholder="Id" autoComplete="username" required autoFocus />
                    <input type="password" name="password" placeholder="Password" autoComplete="current-password" required />
                    <button type="submit">Sign in</button>
                </form>
                {err && <p className="err">{err}</p>}
            </main>
        );
    }

    const [newBookings, ...totals] = await Promise.all([
        count("bookings", "&status=eq.new"),
        count("bookings"),
        ...RESOURCES.map((r) => count(r.table, "", r.pk ?? "id"))
    ]);

    return (
        <Shell email={email} active="" title="Dashboard">
            <div className="grid">
                <Link className="card stat" href="/admin/bookings"><b>{newBookings}</b><span>new bookings</span><small className="muted">{totals[0]} total</small></Link>
                {RESOURCES.map((r, i) => (
                    <Link key={r.key} className="card stat" href={`/admin/${r.key}`}><b>{totals[i + 1]}</b><span>{r.label}</span></Link>
                ))}
                <Link className="card stat" href="/admin/media"><b>⬆</b><span>Media uploads</span></Link>
            </div>
        </Shell>
    );
}
