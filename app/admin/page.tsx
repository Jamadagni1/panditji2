import Link from "next/link";
import { adminEmail } from "@/lib/admin-auth";
import { RESOURCES } from "@/lib/admin-resources";
import { selectRows } from "@/lib/supabase";
import { loginPassword, requestCode, verifyCode } from "./actions";
import Shell from "./Shell";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ email?: string; err?: string }> };

async function count(table: string, filter = "", col = "id") {
    try {
        return String((await selectRows(table, `select=${col}&limit=1000${filter}`)).length);
    } catch {
        return "n/a";
    }
}

export default async function AdminPage({ searchParams }: Props) {
    const { email: pending, err } = await searchParams;
    const email = await adminEmail();

    if (!email) {
        return (
            <main className="card login">
                <h1>Admin login</h1>
                {!process.env.ADMIN_EMAILS && !process.env.ADMIN_USER && <p className="err">ADMIN_EMAILS / ADMIN_USER not set on the server.</p>}
                {pending ? (
                    <form action={verifyCode}>
                        <p className="muted">If {pending} is an admin, a code was emailed to it.</p>
                        <input type="hidden" name="email" value={pending} />
                        <input name="code" inputMode="numeric" autoComplete="one-time-code" placeholder="Code from email" maxLength={10} required autoFocus />
                        <button type="submit">Sign in</button>
                        <Link href="/admin">Use another email</Link>
                    </form>
                ) : (
                    <form action={requestCode}>
                        <input type="email" name="email" placeholder="Admin email" autoComplete="email" required autoFocus />
                        <button type="submit">Email me a code</button>
                    </form>
                )}
                {!pending && (
                    <form action={loginPassword}>
                        <p className="muted">or sign in with id + password</p>
                        <input name="user" placeholder="Id" autoComplete="username" required />
                        <input type="password" name="password" placeholder="Password" autoComplete="current-password" required />
                        <button type="submit">Sign in</button>
                    </form>
                )}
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
