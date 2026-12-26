import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import SubNavbar from "@/components/SubNavbar";
import AuthField from "@/components/auth/AuthField";
import BookingReviewBox from "@/components/support/BookingReviewBox";
import PayButton from "@/components/support/PayButton";
import RefundRequest from "@/components/support/RefundRequest";
import { authCopy } from "@/lib/auth-copy";
import { LANGS, isLang, localeOf, withLang, type Lang } from "@/lib/i18n/config";
import { selectRows } from "@/lib/supabase";
import { currentUser } from "@/lib/user-session";
import { logout } from "../login/actions";
import { cancelBooking, deleteAddress, requestAccountDeletion, saveAddress, updateProfile } from "./actions";
import "../login/login.css";

type BookingKind = "home" | "pandit" | "online_puja" | "kundli" | "event" | "pilgrimage" | "astrology" | "course" | "yoga";
type Tab = "upcoming" | "completed" | "cancelled";

type Booking = {
    id: string;
    created_at: string;
    pooja_type: string;
    pooja_date: string | null;
    address: string;
    status: string;
    booking_kind?: BookingKind | null;
    city?: string | null;
    time_slot?: string | null;
    preferred_language?: string | null;
    samagri_needed?: boolean | null;
    devotee_name?: string | null;
    gotra?: string | null;
    sankalp_details?: string | null;
    prasad_needed?: boolean | null;
    amount_paise?: number | null;
    payment_status?: string | null;
    price_verified?: boolean | null;
};

type OrderItem = { name: string; qty: number };
type Order = { id: string; created_at: string; status: string; payment_status: string; total_paise: number; items: OrderItem[] };
type Payment = { id: string; created_at: string; target_type: "order" | "booking"; target_id: string; amount_paise: number; status: string };
type Profile = { full_name?: string | null; city?: string | null; pincode?: string | null; preferred_lang?: string | null };
type Address = { id: string; label: string; full_name: string; phone: string; address: string; city: string; pincode: string };
type RefundRow = { target_type: string; target_id: string; status: string };

const BASE_SELECT = "id,created_at,pooja_type,pooja_date,address,status";
const FULL_SELECT = `${BASE_SELECT},booking_kind,city,time_slot,preferred_language,samagri_needed,devotee_name,gotra,sankalp_details,prasad_needed,amount_paise,payment_status,price_verified`;

/** Booking and order statuses grouped into the three account tabs. */
const BOOKING_TABS: Record<string, Tab> = { new: "upcoming", confirmed: "upcoming", done: "completed", cancelled: "cancelled" };
const ORDER_TABS: Record<string, Tab> = {
    requested: "upcoming",
    confirmed: "upcoming",
    processing: "upcoming",
    shipped: "upcoming",
    delivered: "completed",
    cancelled: "cancelled"
};

const pick = (lang: Lang, hi: string, en: string) => (lang === "hi" ? hi : en);

const formatRupees = (paise: number) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: paise % 100 === 0 ? 0 : 2
    }).format(paise / 100);

/** Reads an optional table. A missing table or column (migration not run yet) shows as empty instead of breaking the page. */
async function optionalRows<T>(table: string, query: string): Promise<T[]> {
    try {
        return await selectRows<T>(table, query);
    } catch (error) {
        console.error(`${table} unavailable`, error);
        return [];
    }
}

function AddressForm({ lang, address }: { lang: Lang; address?: Address }) {
    const t = (hi: string, en: string) => pick(lang, hi, en);
    return (
        <form action={saveAddress} className="auth-form">
            <input type="hidden" name="lang" value={lang} />
            {address && <input type="hidden" name="id" value={address.id} />}
            <AuthField label={t("लेबल (घर, ऑफिस)", "Label (Home, Office)")} icon="fas fa-tag" name="label" maxLength={60} defaultValue={address?.label ?? ""} />
            <AuthField label={t("पूरा नाम", "Full name")} icon="fas fa-user" name="full_name" maxLength={150} required defaultValue={address?.full_name ?? ""} />
            <AuthField label={t("मोबाइल नंबर", "Mobile number")} icon="fas fa-phone" type="tel" name="phone" maxLength={20} required defaultValue={address?.phone ?? ""} />
            <AuthField label={t("पता", "Address")} icon="fas fa-map-marked-alt" name="address" maxLength={500} required defaultValue={address?.address ?? ""} />
            <AuthField label={t("शहर", "City")} icon="fas fa-city" name="city" maxLength={100} required defaultValue={address?.city ?? ""} />
            <AuthField label={t("पिनकोड", "Pincode")} icon="fas fa-map-marker-alt" name="pincode" inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} required defaultValue={address?.pincode ?? ""} />
            <button type="submit" className="book-btn auth-submit">{address ? t("पता सेव करें", "Save address") : t("पता जोड़ें", "Add address")}</button>
        </form>
    );
}

export const metadata: Metadata = { title: "My account | Panditji Seva", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AccountPage({
    params,
    searchParams
}: {
    params: Promise<{ lang: string }>;
    searchParams: Promise<{ tab?: string; deletion?: string; profile?: string; address?: string }>;
}) {
    const { lang: rawLang } = await params;
    if (!isLang(rawLang)) return null;
    const lang: Lang = rawLang;
    const user = await currentUser();
    if (!user) redirect(`${withLang(lang, "/login")}?next=%2Faccount`);

    const query = await searchParams;
    const deletionStatus = query?.deletion;
    const tab: Tab = query?.tab === "completed" || query?.tab === "cancelled" ? query.tab : "upcoming";

    const c = authCopy(lang);
    const t = (hi: string, en: string) => pick(lang, hi, en);
    const isHi = lang === "hi";
    const kindLabels: Record<BookingKind, string> = isHi
        ? {
              home: "घर पर पूजा",
              pandit: "पंडित बुकिंग",
              online_puja: "ऑनलाइन पूजा",
              kundli: "कुंडली मिलान",
              event: "कथा व आयोजन",
              pilgrimage: "तीर्थ यात्रा",
              astrology: "ज्योतिष",
              course: "कोर्स",
              yoga: "योग"
          }
        : {
              home: "Home Puja",
              pandit: "Pandit Booking",
              online_puja: "Online Puja",
              kundli: "Kundli Matching",
              event: "Religious Event",
              pilgrimage: "Pilgrimage",
              astrology: "Astrology",
              course: "Course",
              yoga: "Yoga"
          };
    const orderStatusLabel: Record<string, string> = isHi
        ? { requested: "अनुरोध", confirmed: "कन्फ़र्म", processing: "तैयार हो रहा है", shipped: "भेज दिया गया", delivered: "पहुँच गया", cancelled: "रद्द" }
        : { requested: "Requested", confirmed: "Confirmed", processing: "Processing", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled" };
    const paymentLabel: Record<string, string> = isHi
        ? { unpaid: "भुगतान बाकी", paid: "भुगतान हो गया", refunded: "रिफंड हुआ", created: "शुरू हुआ", failed: "विफल" }
        : { unpaid: "Unpaid", paid: "Paid", refunded: "Refunded", created: "Started", failed: "Failed" };
    const refundLabel: Record<string, string> = isHi
        ? { requested: "समीक्षा में", approved: "स्वीकृत", rejected: "अस्वीकृत", refunded: "रिफंड हुआ" }
        : { requested: "Under review", approved: "Approved", rejected: "Rejected", refunded: "Refunded" };
    const tabLabel: Record<Tab, string> = isHi
        ? { upcoming: "आने वाली", completed: "पूर्ण", cancelled: "रद्द" }
        : { upcoming: "Upcoming", completed: "Completed", cancelled: "Cancelled" };
    const yes = t("हाँ", "Yes");
    const no = t("नहीं", "No");

    const filter = `user_id=eq.${user.id}&order=created_at.desc&limit=100`;
    let bookings: Booking[];
    try {
        bookings = await selectRows<Booking>("bookings", `select=${FULL_SELECT}&${filter}`);
    } catch {
        bookings = await selectRows<Booking>("bookings", `select=${BASE_SELECT}&${filter}`);
    }
    const [profileRows, addresses, orders, payments, refunds] = await Promise.all([
        optionalRows<Profile>("profiles", `id=eq.${user.id}&select=full_name,city,pincode,preferred_lang`),
        optionalRows<Address>("saved_addresses", `user_id=eq.${user.id}&order=created_at.desc&select=id,label,full_name,phone,address,city,pincode`),
        optionalRows<Order>("orders", `user_id=eq.${user.id}&order=created_at.desc&limit=100&select=id,created_at,status,payment_status,total_paise,items`),
        optionalRows<Payment>("payments", `user_id=eq.${user.id}&order=created_at.desc&limit=50&select=id,created_at,target_type,target_id,amount_paise,status`),
        optionalRows<RefundRow>("refund_requests", `user_id=eq.${user.id}&select=target_type,target_id,status`)
    ]);

    const profile: Profile = profileRows[0] ?? {};
    const refundByTarget = new Map<string, string>(refunds.map((r): [string, string] => [`${r.target_type}:${r.target_id}`, r.status]));
    const visibleBookings = bookings.filter((b) => (BOOKING_TABS[b.status] ?? "upcoming") === tab);
    const visibleOrders = orders.filter((o) => (ORDER_TABS[o.status] ?? "upcoming") === tab);
    const when = new Intl.DateTimeFormat(localeOf(lang), { dateStyle: "medium", timeZone: "Asia/Kolkata" });

    const payLabels = {
        pay: t("अभी भुगतान करें", "Pay now"),
        busy: t("भुगतान शुरू हो रहा है...", "Opening payment..."),
        unavailable: t("भुगतान अभी उपलब्ध नहीं है। थोड़ी देर बाद कोशिश करें।", "Payment is not available right now. Try again shortly."),
        failed: t("भुगतान शुरू नहीं हो सका।", "Payment could not be started.")
    };
    const refundLabels = {
        open: t("रिफंड का अनुरोध करें", "Request refund"),
        title: t("रिफंड अनुरोध", "Refund request"),
        reason: t("कारण", "Reason"),
        submit: t("अनुरोध भेजें", "Send request"),
        busy: t("भेजा जा रहा है...", "Sending..."),
        sent: t("रिफंड अनुरोध दर्ज हो गया है। टीम जल्द समीक्षा करेगी।", "Refund request received. Our team will review it."),
        failed: t("अनुरोध नहीं भेजा जा सका। कृपया बाद में कोशिश करें।", "Request could not be sent. Please try again later.")
    };

    return (
        <>
            <SubNavbar />
            <main className="account-page">
                <div className="account-head">
                    <div>
                        <h1>{profile.full_name || user.name || c.account}</h1>
                        <p>{user.email}</p>
                        {user.phone && <p>{user.phone}</p>}
                    </div>
                    <form action={logout}>
                        <input type="hidden" name="lang" value={lang} />
                        <button type="submit" className="link-btn">{c.logout}</button>
                    </form>
                </div>

                <div className="account-links">
                    <Link href={withLang(lang, "/track-booking")} className="link-btn account-link-btn">
                        <i className="fas fa-route" aria-hidden="true"></i> {t("बुकिंग ट्रैक करें", "Track Booking")}
                    </Link>
                    <Link href={withLang(lang, "/support")} className="link-btn account-link-btn">
                        <i className="fas fa-headset" aria-hidden="true"></i> {t("सहायता व शिकायत", "Help & Support")}
                    </Link>
                    <Link href={withLang(lang, "/privacy")} className="link-btn account-link-btn">
                        <i className="fas fa-shield-alt" aria-hidden="true"></i> {t("गोपनीयता नीति", "Privacy Policy")}
                    </Link>
                    <Link href={withLang(lang, "/terms")} className="link-btn account-link-btn">
                        <i className="fas fa-file-contract" aria-hidden="true"></i> {t("नियम व शर्तें", "Terms & Conditions")}
                    </Link>
                </div>

                <nav className="account-links" aria-label={t("खाते के भाग", "Account sections")}>
                    <a href="#profile" className="link-btn account-link-btn">{t("मेरी प्रोफ़ाइल", "My profile")}</a>
                    <a href="#payments" className="link-btn account-link-btn">{t("भुगतान इतिहास", "Payment history")}</a>
                    <a href="#addresses" className="link-btn account-link-btn">{t("सेव्ड पते", "Saved addresses")}</a>
                </nav>

                <section className="booking-item" id="profile">
                    <h2>{t("मेरी प्रोफ़ाइल", "My profile")}</h2>
                    {query?.profile === "saved" && <p className="auth-msg ok" role="status">{t("प्रोफ़ाइल सेव हो गई।", "Profile saved.")}</p>}
                    {query?.profile === "error" && <p className="auth-msg err" role="alert">{t("प्रोफ़ाइल सेव नहीं हो सकी। जानकारी जांचें।", "Profile could not be saved. Check the details.")}</p>}
                    <form action={updateProfile} className="auth-form">
                        <input type="hidden" name="lang" value={lang} />
                        <AuthField label={c.name} icon="fas fa-user" name="name" maxLength={100} required defaultValue={profile.full_name || user.name} />
                        <p className="muted">{c.phone}: {user.phone || user.email}</p>
                        <AuthField label={c.city} icon="fas fa-city" name="city" maxLength={100} defaultValue={profile.city ?? ""} />
                        <AuthField label={c.pincode} icon="fas fa-map-marker-alt" name="pincode" inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} defaultValue={profile.pincode ?? ""} />
                        <div className="auth-field">
                            <label htmlFor="preferred-lang">{t("भाषा", "Language")}</label>
                            <div className="auth-input">
                                <i className="fas fa-language" aria-hidden="true"></i>
                                <select id="preferred-lang" name="preferred_lang" defaultValue={profile.preferred_lang ?? lang}>
                                    {LANGS.map((l) => (
                                        <option key={l.code} value={l.code}>{l.name}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <button type="submit" className="book-btn auth-submit">{t("प्रोफ़ाइल सेव करें", "Save profile")}</button>
                    </form>
                </section>

                <nav className="account-links account-tabs" aria-label={t("बुकिंग और ऑर्डर फ़िल्टर", "Filter bookings and orders")}>
                    {(["upcoming", "completed", "cancelled"] as Tab[]).map((key) => (
                        <Link
                            key={key}
                            href={withLang(lang, `/account?tab=${key}`)}
                            className="link-btn account-link-btn"
                            aria-current={tab === key ? "page" : undefined}
                        >
                            {tabLabel[key]}
                        </Link>
                    ))}
                </nav>

                <section className="account-bookings">
                    <h2>{t("मेरे ऑर्डर", "My orders")}</h2>
                    {!visibleOrders.length && <p className="account-empty">{t("इस श्रेणी में कोई ऑर्डर नहीं है।", "No orders in this list.")}</p>}
                    {visibleOrders.map((o) => {
                        const items = Array.isArray(o.items) ? o.items : [];
                        const unpaid = o.payment_status === "unpaid" && o.status !== "cancelled";
                        const paid = o.payment_status === "paid";
                        const refund = refundByTarget.get(`order:${o.id}`);
                        return (
                            <article className="booking-item" key={o.id}>
                                <div className="row">
                                    <strong>{t("ऑर्डर", "Order")} #{o.id.slice(0, 8).toUpperCase()}</strong>
                                    <span className="booking-tags">
                                        <span className="status-tag">{orderStatusLabel[o.status] ?? o.status}</span>
                                        <span className="status-tag">{paymentLabel[o.payment_status] ?? o.payment_status}</span>
                                    </span>
                                </div>
                                {items.length > 0 && <p className="muted">{items.map((i) => `${i.name} × ${i.qty}`).join(" · ")}</p>}
                                <p className="muted">
                                    {formatRupees(o.total_paise)} · {when.format(new Date(o.created_at))}
                                </p>
                                <div className="account-actions">
                                    {unpaid && <PayButton kind="order" id={o.id} labels={payLabels} />}
                                    {paid && (
                                        <Link href={withLang(lang, `/account/invoice/order/${o.id}`)} className="link-btn">
                                            {t("इनवॉइस देखें", "View invoice")}
                                        </Link>
                                    )}
                                    {paid && !refund && <RefundRequest targetType="order" targetId={o.id} labels={refundLabels} />}
                                    {refund && <span className="muted">{t("रिफंड", "Refund")}: {refundLabel[refund] ?? refund}</span>}
                                </div>
                            </article>
                        );
                    })}
                </section>

                <section className="account-bookings">
                    <h2>{c.myBookings}</h2>
                    {!visibleBookings.length && <p className="account-empty">{t("इस श्रेणी में कोई बुकिंग नहीं है।", "No bookings in this list.")}</p>}
                    {visibleBookings.map((b) => {
                        const kindKey: BookingKind = b.booking_kind && b.booking_kind in kindLabels ? b.booking_kind : "home";
                        const details = [
                            b.time_slot,
                            b.city,
                            b.preferred_language && `${t("भाषा", "Language")}: ${b.preferred_language}`,
                            b.samagri_needed != null && `${t("सामग्री", "Samagri")}: ${b.samagri_needed ? yes : no}`,
                            b.devotee_name && `${t("यजमान", "Devotee")}: ${b.devotee_name}`,
                            b.gotra && `${t("गोत्र", "Gotra")}: ${b.gotra}`,
                            b.prasad_needed != null && `${t("प्रसाद", "Prasad")}: ${b.prasad_needed ? yes : no}`,
                            b.amount_paise != null &&
                                `${t("अनुमानित राशि", "Est. amount")}: ${formatRupees(b.amount_paise)}${b.payment_status ? ` (${paymentLabel[b.payment_status] ?? b.payment_status})` : ""}`
                        ].filter(Boolean) as string[];
                        const unpaid =
                            b.payment_status === "unpaid" && b.price_verified === true && b.status !== "cancelled" && (b.amount_paise ?? 0) > 0;
                        const paid = b.payment_status === "paid";
                        const refund = refundByTarget.get(`booking:${b.id}`);

                        return (
                            <article className="booking-item" key={b.id}>
                                <div className="row">
                                    <strong>{b.pooja_type}</strong>
                                    <span className="booking-tags">
                                        <span className="status-tag">{kindLabels[kindKey]}</span>
                                        <span className={`status-tag ${b.status}`}>{c.status[b.status] ?? b.status}</span>
                                    </span>
                                </div>
                                {details.length > 0 && <p className="muted">{details.join(" · ")}</p>}
                                {b.sankalp_details && <p className="muted">{t("संकल्प", "Sankalp")}: {b.sankalp_details}</p>}
                                {b.address && <p className="muted">{b.address}</p>}
                                <p className="muted">
                                    {b.pooja_date && `${when.format(new Date(`${b.pooja_date}T00:00:00`))} · `}
                                    {when.format(new Date(b.created_at))}
                                </p>
                                <div className="account-actions">
                                    <Link href={withLang(lang, `/track-booking?id=${encodeURIComponent(b.id)}`)} className="link-btn">
                                        {t("लाइव स्थिति ट्रैक करें", "Track Live Status")}
                                    </Link>
                                    {unpaid && <PayButton kind="booking" id={b.id} labels={payLabels} />}
                                    {paid && (
                                        <Link href={withLang(lang, `/account/invoice/booking/${b.id}`)} className="link-btn">
                                            {t("इनवॉइस देखें", "View invoice")}
                                        </Link>
                                    )}
                                    {paid && !refund && <RefundRequest targetType="booking" targetId={b.id} labels={refundLabels} />}
                                    {refund && <span className="muted">{t("रिफंड", "Refund")}: {refundLabel[refund] ?? refund}</span>}
                                    {b.status === "new" && (
                                        <form action={cancelBooking} className="cancel-form cancel-form-inline">
                                            <input type="hidden" name="id" value={b.id} />
                                            <input type="hidden" name="lang" value={lang} />
                                            <button type="submit" className="link-btn">{c.cancel}</button>
                                        </form>
                                    )}
                                </div>
                                {b.status === "done" && (
                                    <BookingReviewBox
                                        bookingId={b.id}
                                        defaultName={user.name || b.devotee_name || t("भक्त", "Devotee")}
                                        defaultCity={b.city}
                                        lang={lang}
                                    />
                                )}
                            </article>
                        );
                    })}
                </section>

                <section className="account-bookings" id="payments">
                    <h2>{t("भुगतान इतिहास", "Payment history")}</h2>
                    {!payments.length && <p className="account-empty">{t("अभी कोई भुगतान नहीं है।", "No payments yet.")}</p>}
                    {payments.map((p) => (
                        <article className="booking-item" key={p.id}>
                            <div className="row">
                                <strong>
                                    {p.target_type === "order" ? t("ऑर्डर", "Order") : t("बुकिंग", "Booking")} #{p.target_id.slice(0, 8).toUpperCase()}
                                </strong>
                                <span className="status-tag">{paymentLabel[p.status] ?? p.status}</span>
                            </div>
                            <p className="muted">
                                {formatRupees(p.amount_paise)} · {when.format(new Date(p.created_at))}
                            </p>
                            {p.status === "paid" && (
                                <Link href={withLang(lang, `/account/invoice/${p.target_type}/${p.target_id}`)} className="link-btn">
                                    {t("इनवॉइस देखें", "View invoice")}
                                </Link>
                            )}
                        </article>
                    ))}
                </section>

                <section className="account-bookings" id="addresses">
                    <h2>{t("सेव्ड पते", "Saved addresses")}</h2>
                    {query?.address === "saved" && <p className="auth-msg ok" role="status">{t("पता सेव हो गया।", "Address saved.")}</p>}
                    {query?.address === "limit" && <p className="auth-msg err" role="alert">{t("आप अधिकतम 10 पते सेव कर सकते हैं।", "You can save up to 10 addresses.")}</p>}
                    {query?.address === "error" && <p className="auth-msg err" role="alert">{t("पता सेव नहीं हो सका। जानकारी जांचें।", "Address could not be saved. Check the details.")}</p>}
                    {!addresses.length && <p className="account-empty">{t("अभी कोई पता सेव नहीं है।", "No saved addresses yet.")}</p>}
                    {addresses.map((a) => (
                        <article className="booking-item" key={a.id}>
                            <strong>{a.label || a.full_name}</strong>
                            <p className="muted">
                                {a.full_name} · {a.phone}
                            </p>
                            <p className="muted">
                                {a.address}, {a.city} {a.pincode}
                            </p>
                            <div className="account-actions account-actions-flush">
                                <details>
                                    <summary className="link-btn">{t("बदलें", "Edit")}</summary>
                                    <AddressForm lang={lang} address={a} />
                                </details>
                                <form action={deleteAddress}>
                                    <input type="hidden" name="id" value={a.id} />
                                    <button type="submit" className="link-btn danger-btn">{t("हटाएं", "Delete")}</button>
                                </form>
                            </div>
                        </article>
                    ))}
                    {addresses.length < 10 && (
                        <details open={!addresses.length}>
                            <summary className="link-btn">{t("नया पता जोड़ें", "Add a new address")}</summary>
                            <AddressForm lang={lang} />
                        </details>
                    )}
                </section>

                <section className="booking-item danger-zone" aria-labelledby="account-deletion-heading">
                    <h2 id="account-deletion-heading" className="danger-heading">
                        {t("अकाउंट डिलीट करने का अनुरोध", "Account Deletion Request")}
                    </h2>
                    <p className="muted danger-desc">
                        {isHi
                            ? "हमारी गोपनीयता और डेटा रिटेंशन नीति के अनुसार आप अपने अकाउंट और व्यक्तिगत जानकारी (कुंडली विवरण सहित) को हटाने का अनुरोध कर सकते हैं। कानूनी/बिलिंग रिकॉर्ड को छोड़कर आपका डेटा 30 दिनों के भीतर सत्यापित कर हटाया जाएगा।"
                            : "Under our Privacy & Data Retention Policy, you can request deletion of your account and personal information (including private Kundli details). Our team will verify and process deletion within 30 days, subject to mandatory legal/invoice retention."}
                    </p>

                    {deletionStatus === "requested" && (
                        <div className="auth-msg ok" role="status">
                            {isHi
                                ? "आपका अकाउंट डिलीशन अनुरोध दर्ज कर लिया गया है। हमारी टीम शीघ्र ही इसकी पुष्टि करेगी।"
                                : "Your account deletion request has been submitted. Our team will verify and confirm shortly."}
                        </div>
                    )}
                    {deletionStatus === "error" && (
                        <div className="auth-msg err" role="alert">
                            {isHi
                                ? "अनुरोध दर्ज करने में समस्या आई। कृपया सहायता पृष्ठ से संपर्क करें।"
                                : "Could not record your request right now. Please contact our support team."}
                        </div>
                    )}

                    <form action={requestAccountDeletion} className="deletion-form">
                        <input type="hidden" name="lang" value={lang} />
                        <label htmlFor="deletion-reason" className="muted deletion-label">
                            {t("कारण (वैकल्पिक)", "Reason (optional)")}
                        </label>
                        <textarea
                            id="deletion-reason"
                            name="reason"
                            rows={2}
                            maxLength={1000}
                            className="danger-textarea"
                            placeholder={t("यदि आप कारण साझा करना चाहते हैं...", "Optional reason for requesting account deletion...")}
                        />
                        <div className="danger-actions">
                            <button type="submit" className="link-btn danger-btn">
                                {t("अकाउंट डिलीशन अनुरोध भेजें", "Request Account Deletion")}
                            </button>
                            <Link href={withLang(lang, "/privacy")} className="danger-policy-link">
                                {t("डेटा रिटेंशन नीति पढ़ें", "Read Data Retention Policy")}
                            </Link>
                        </div>
                    </form>
                </section>
            </main>
        </>
    );
}
