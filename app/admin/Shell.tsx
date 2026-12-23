import Link from "next/link";
import { RESOURCES } from "@/lib/admin-resources";
import { logout } from "./actions";

const LINKS = [
    { href: "/admin", label: "Dashboard", key: "" },
    { href: "/admin/bookings", label: "Bookings", key: "bookings" },
    { href: "/admin/pandit-approvals", label: "Pandit Approvals", key: "pandit-approvals" },
    { href: "/admin/pandit-manage", label: "All Pandits", key: "pandit-manage" },
    { href: "/admin/vendors", label: "Vendor KYC", key: "vendors" },
    { href: "/admin/payments", label: "Payments & CSV", key: "payments" },
    { href: "/admin/site", label: "Site info", key: "site" },
    { href: "/admin/texts", label: "Site texts", key: "texts" },
    ...RESOURCES.map((r) => ({ href: `/admin/${r.key}`, label: r.label, key: r.key })),
    { href: "/admin/media", label: "Media", key: "media" }
];

export default function Shell({ email, active, title, flash, children }: { email: string; active: string; title: string; flash?: { ok?: string; err?: string }; children: React.ReactNode }) {
    return (
        <div className="shell">
            <nav className="side" aria-label="Admin navigation">
                <div className="side-brand">
                    <strong>Panditji Seva</strong>
                    <span>Admin Console</span>
                </div>
                <div className="side-links">
                    {LINKS.map((l) => (
                        <Link key={l.key} href={l.href} className={l.key === active ? "on" : undefined}>{l.label}</Link>
                    ))}
                </div>
                <div className="side-foot">
                    <span className="muted who">{email}</span>
                    <form action={logout}>
                        <button type="submit" className="ghost">Log out</button>
                    </form>
                </div>
            </nav>
            <main>
                <header className="bar"><h1>{title}</h1></header>
                {flash?.ok && <p className="ok" role="status">{flash.ok}</p>}
                {flash?.err && <p className="err" role="alert">{flash.err}</p>}
                {children}
            </main>
        </div>
    );
}
