import type { Metadata } from "next";
import { redirect } from "next/navigation";
import SubNavbar from "@/components/SubNavbar";
import { authCopy } from "@/lib/auth-copy";
import { isLang, localeOf, withLang } from "@/lib/i18n/config";
import { selectRows } from "@/lib/supabase";
import { currentUser } from "@/lib/user-session";
import { logout } from "../login/actions";
import { cancelBooking } from "./actions";
import "../login/login.css";

type Booking = { id: string; created_at: string; pooja_type: string; pooja_date: string | null; address: string; status: string };

export const metadata: Metadata = { title: "My account | Panditji Seva", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AccountPage({ params }: { params: Promise<{ lang: string }> }) {
    const { lang } = await params;
    if (!isLang(lang)) return null;
    const user = await currentUser();
    if (!user) redirect(`${withLang(lang, "/login")}?next=%2Faccount`);

    const c = authCopy(lang);
    const bookings = await selectRows<Booking>(
        "bookings",
        `select=id,created_at,pooja_type,pooja_date,address,status&user_id=eq.${user.id}&order=created_at.desc&limit=100`
    );
    const when = new Intl.DateTimeFormat(localeOf(lang), { dateStyle: "medium", timeZone: "Asia/Kolkata" });

    return (
        <>
            <SubNavbar />
            <main className="account-page">
                <div className="account-head">
                    <div>
                        <h1>{user.name || c.account}</h1>
                        <p>{user.email}</p>
                        {user.phone && <p>{user.phone}</p>}
                    </div>
                    <form action={logout}>
                        <input type="hidden" name="lang" value={lang} />
                        <button type="submit" className="link-btn">{c.logout}</button>
                    </form>
                </div>

                <section className="account-bookings">
                    <h2>{c.myBookings}</h2>
                    {!bookings.length && <p>{c.noBookings}</p>}
                    {bookings.map((b) => (
                        <article className="booking-item" key={b.id}>
                            <div className="row">
                                <strong>{b.pooja_type}</strong>
                                <span className={`status-tag ${b.status}`}>{c.status[b.status] ?? b.status}</span>
                            </div>
                            <p className="muted">{b.address}</p>
                            <p className="muted">
                                {b.pooja_date && `${when.format(new Date(`${b.pooja_date}T00:00:00`))} · `}
                                {when.format(new Date(b.created_at))}
                            </p>
                            {b.status === "new" && (
                                <form action={cancelBooking}>
                                    <input type="hidden" name="id" value={b.id} />
                                    <input type="hidden" name="lang" value={lang} />
                                    <button type="submit" className="link-btn">{c.cancel}</button>
                                </form>
                            )}
                        </article>
                    ))}
                </section>
            </main>
        </>
    );
}
