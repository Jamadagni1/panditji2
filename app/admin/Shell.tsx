import Link from "next/link";
import { canAccess, type AdminRole } from "@/lib/admin-auth";
import { RESOURCES, resourceArea, type AdminArea } from "@/lib/admin-resources";
import { logout } from "./actions";

const LINKS: { href: string; label: string; key: string; area: AdminArea }[] = [
    { href: "/admin", label: "Dashboard", key: "", area: "dashboard" },
    { href: "/admin/customers", label: "Customers", key: "customers", area: "customers" },
    { href: "/admin/bookings", label: "Bookings", key: "bookings", area: "bookings" },
    { href: "/admin/pandit-approvals", label: "Pandit Approvals", key: "pandit-approvals", area: "vendors" },
    { href: "/admin/pandit-manage", label: "All Pandits", key: "pandit-manage", area: "catalogue" },
    { href: "/admin/vendors", label: "Vendor KYC & Performance", key: "vendors", area: "vendors" },
    { href: "/admin/vendor-services", label: "Vendor Services", key: "vendor-services", area: "vendors" },
    { href: "/admin/refunds", label: "Refund Requests", key: "refunds", area: "payments" },
    { href: "/admin/payouts", label: "Payouts & Settlements", key: "payouts", area: "payments" },
    { href: "/admin/payments", label: "Payments & CSV", key: "payments", area: "payments" },
    { href: "/admin/site", label: "Site info", key: "site", area: "content" },
    { href: "/admin/texts", label: "Site texts", key: "texts", area: "content" },
    ...RESOURCES.map((r) => ({ href: `/admin/${r.key}`, label: r.label, key: r.key, area: resourceArea(r) })),
    { href: "/admin/media", label: "Media", key: "media", area: "content" },
    { href: "/admin/activity", label: "Activity", key: "activity", area: "activity" },
    { href: "/admin/admins", label: "Admin Users", key: "admins", area: "admins" }
];

export default function Shell({ email, role, active, title, flash, children }: { email: string; role: AdminRole; active: string; title: string; flash?: { ok?: string; err?: string }; children: React.ReactNode }) {
    const links = LINKS.filter((l) => canAccess(role, l.area));
    return (
        <div className="shell">
            <nav className="side" aria-label="Admin navigation">
                <div className="side-brand">
                    <strong>Panditji Seva</strong>
                    <span>Admin Console</span>
                </div>
                <div className="side-links">
                    {links.map((l) => (
                        <Link key={l.key} href={l.href} className={l.key === active ? "on" : undefined}>{l.label}</Link>
                    ))}
                </div>
                <div className="side-foot">
                    <span className="muted who">{email} · {role}</span>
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
