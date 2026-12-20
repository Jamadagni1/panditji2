import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import SubNavbar from "@/components/SubNavbar";
import { authCopy } from "@/lib/auth-copy";
import { isLang, localeOf, withLang } from "@/lib/i18n/config";
import { selectRows } from "@/lib/supabase";
import { currentUser } from "@/lib/user-session";
import { logout } from "../login/actions";
import { cancelBooking, requestAccountDeletion } from "./actions";
import BookingReviewBox from "@/components/support/BookingReviewBox";
import "../login/login.css";

type BookingKind = "home" | "pandit" | "online_puja" | "kundli" | "event" | "pilgrimage" | "astrology" | "course" | "yoga";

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
};

const BASE_SELECT = "id,created_at,pooja_type,pooja_date,address,status";
const FULL_SELECT = `${BASE_SELECT},booking_kind,city,time_slot,preferred_language,samagri_needed,devotee_name,gotra,sankalp_details,prasad_needed,amount_paise,payment_status`;

const formatRupees = (paise: number) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: paise % 100 === 0 ? 0 : 2
    }).format(paise / 100);

export const metadata: Metadata = { title: "My account | Panditji Seva", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AccountPage({
    params,
    searchParams
}: {
    params: Promise<{ lang: string }>;
    searchParams: Promise<{ deletion?: string }>;
}) {
    const { lang } = await params;
    if (!isLang(lang)) return null;
    const user = await currentUser();
    if (!user) redirect(`${withLang(lang, "/login")}?next=%2Faccount`);

    const query = await searchParams;
    const deletionStatus = query?.deletion;

    const c = authCopy(lang);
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
    const yes = isHi ? "हाँ" : "Yes";
    const no = isHi ? "नहीं" : "No";

    const filter = `user_id=eq.${user.id}&order=created_at.desc&limit=100`;
    let bookings: Booking[];
    try {
        bookings = await selectRows<Booking>("bookings", `select=${FULL_SELECT}&${filter}`);
    } catch {
        bookings = await selectRows<Booking>("bookings", `select=${BASE_SELECT}&${filter}`);
    }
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

                <div className="account-links">
                    <Link href={withLang(lang, "/track-booking")} className="link-btn account-link-btn">
                        <i className="fas fa-route" aria-hidden="true"></i>{" "}
                        {isHi ? "बुकिंग ट्रैक करें" : "Track Booking"}
                    </Link>
                    <Link href={withLang(lang, "/support")} className="link-btn account-link-btn">
                        <i className="fas fa-headset" aria-hidden="true"></i>{" "}
                        {isHi ? "सहायता व शिकायत" : "Help & Support"}
                    </Link>
                    <Link href={withLang(lang, "/privacy")} className="link-btn account-link-btn">
                        <i className="fas fa-shield-alt" aria-hidden="true"></i>{" "}
                        {isHi ? "गोपनीयता नीति" : "Privacy Policy"}
                    </Link>
                    <Link href={withLang(lang, "/terms")} className="link-btn account-link-btn">
                        <i className="fas fa-file-contract" aria-hidden="true"></i>{" "}
                        {isHi ? "नियम व शर्तें" : "Terms & Conditions"}
                    </Link>
                </div>

                <section className="account-bookings">
                    <h2>{c.myBookings}</h2>
                    {!bookings.length && <p className="account-empty">{c.noBookings}</p>}
                    {bookings.map((b) => {
                        const kindKey: BookingKind = b.booking_kind && b.booking_kind in kindLabels ? b.booking_kind : "home";
                        const details = [
                            b.time_slot,
                            b.city,
                            b.preferred_language && `${isHi ? "भाषा" : "Language"}: ${b.preferred_language}`,
                            b.samagri_needed != null && `${isHi ? "सामग्री" : "Samagri"}: ${b.samagri_needed ? yes : no}`,
                            b.devotee_name && `${isHi ? "यजमान" : "Devotee"}: ${b.devotee_name}`,
                            b.gotra && `${isHi ? "गोत्र" : "Gotra"}: ${b.gotra}`,
                            b.prasad_needed != null && `${isHi ? "प्रसाद" : "Prasad"}: ${b.prasad_needed ? yes : no}`,
                            b.amount_paise != null &&
                                `${isHi ? "अनुमानित राशि" : "Est. amount"}: ${formatRupees(b.amount_paise)}${b.payment_status ? ` (${b.payment_status})` : ""}`
                        ].filter(Boolean) as string[];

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
                                {b.sankalp_details && <p className="muted">{isHi ? "संकल्प" : "Sankalp"}: {b.sankalp_details}</p>}
                                {b.address && <p className="muted">{b.address}</p>}
                                <p className="muted">
                                    {b.pooja_date && `${when.format(new Date(`${b.pooja_date}T00:00:00`))} · `}
                                    {when.format(new Date(b.created_at))}
                                </p>
                                <div style={{ display: "flex", gap: "0.9rem", flexWrap: "wrap", alignItems: "center", marginTop: "0.4rem" }}>
                                    <Link
                                        href={withLang(lang, `/track-booking?id=${encodeURIComponent(b.id)}`)}
                                        className="link-btn"
                                    >
                                        {isHi ? "लाइव स्थिति ट्रैक करें" : "Track Live Status"}
                                    </Link>
                                    {b.status === "new" && (
                                        <form action={cancelBooking} className="cancel-form" style={{ marginTop: 0 }}>
                                            <input type="hidden" name="id" value={b.id} />
                                            <input type="hidden" name="lang" value={lang} />
                                            <button type="submit" className="link-btn">{c.cancel}</button>
                                        </form>
                                    )}
                                </div>
                                {b.status === "done" && (
                                    <BookingReviewBox
                                        bookingId={b.id}
                                        defaultName={user.name || b.devotee_name || (isHi ? "भक्त" : "Devotee")}
                                        defaultCity={b.city}
                                        lang={lang}
                                    />
                                )}
                            </article>
                        );
                    })}
                </section>

                <section
                    className="booking-item danger-zone"
                    aria-labelledby="account-deletion-heading"
                >
                    <h2 id="account-deletion-heading" className="danger-heading">
                        {isHi ? "अकाउंट डिलीट करने का अनुरोध" : "Account Deletion Request"}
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
                            {isHi ? "कारण (वैकल्पिक)" : "Reason (optional)"}
                        </label>
                        <textarea
                            id="deletion-reason"
                            name="reason"
                            rows={2}
                            maxLength={1000}
                            className="danger-textarea"
                            placeholder={
                                isHi
                                    ? "यदि आप कारण साझा करना चाहते हैं..."
                                    : "Optional reason for requesting account deletion..."
                            }
                        />
                        <div className="danger-actions">
                            <button
                                type="submit"
                                className="link-btn danger-btn"
                            >
                                {isHi ? "अकाउंट डिलीशन अनुरोध भेजें" : "Request Account Deletion"}
                            </button>
                            <Link
                                href={withLang(lang, "/privacy")}
                                className="danger-policy-link"
                            >
                                {isHi ? "डेटा रिटेंशन नीति पढ़ें" : "Read Data Retention Policy"}
                            </Link>
                        </div>
                    </form>
                </section>
            </main>
        </>
    );
}
