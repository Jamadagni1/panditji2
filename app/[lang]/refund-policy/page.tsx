import type { Metadata } from "next";
import Link from "next/link";
import SubNavbar from "@/components/SubNavbar";
import { DEFAULT_LANG, isLang, withLang } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/i18n/metadata";
import "../marketplace.css";
import "../content-pages.css";
import { biOf } from "@/lib/i18n/bi";
import { loadDictionary } from "@/lib/i18n/load";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata(
        (await params).lang,
        "/refund-policy",
        "Refund & Cancellation Policy | Panditji Seva",
        "Clear cancellation windows, rescheduling rules, and refund status flow for Pandit Booking, Online Puja, Astrology, Events, Pilgrimage, and Products."
    );
}

export default async function RefundPolicyPage({ params }: { params: Promise<{ lang: string }> }) {
    const rawLang = (await params).lang;
    const lang = isLang(rawLang) ? rawLang : DEFAULT_LANG;
    const bi = biOf(lang, await loadDictionary(lang));

    return (
        <>
            <SubNavbar />
            <main className="mp-page cp-page">
                <div className="mp-container-narrow">
                <section className="mp-hero">
                    <span className="mp-eyebrow">
                        <i className="fas fa-undo-alt" aria-hidden="true"></i>{" "}
                        {bi("रिफंड एवं रद्दीकरण", "Refund Policy")}
                    </span>
                    <h1 className="mp-title">{bi("रिफंड एवं रद्दीकरण नीति", "Refund & Cancellation Policy")}</h1>
                    <p className="mp-subtitle">{bi("अंतिम अपडेट: दिसंबर 2026", "Last updated: December 2026")}</p>
                </section>

                <article className="mp-prose">
                    <p>
                        We aim for complete transparency around cancellations, rescheduling, and refunds. Exact
                        cancellation terms may also appear on individual service or temple package detail pages before
                        booking confirmation.
                    </p>

                    <h2>1. Cancellation Windows by Service</h2>
                    <div className="mp-table-wrap" style={{ marginTop: 10 }}>
                    <table className="mp-table">
                        <thead>
                            <tr>
                                <th>Service Category</th>
                                <th>Cancellation Window</th>
                                <th>Refund Eligibility</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td>Pandit Booking (Local)</td>
                                <td>24+ hours before scheduled slot</td>
                                <td>100% refund or free reschedule</td>
                            </tr>
                            <tr>
                                <td>Pandit Booking (Local)</td>
                                <td>4–24 hours before scheduled slot</td>
                                <td>50% refund (or free reschedule subject to availability)</td>
                            </tr>
                            <tr>
                                <td>Pandit Booking (Local)</td>
                                <td>Under 4 hours / no-show</td>
                                <td>No refund (provider already dispatched/reserved)</td>
                            </tr>
                            <tr>
                                <td>Online / Temple Puja</td>
                                <td>24+ hours before Sankalp</td>
                                <td>100% refund prior to temple booking lock</td>
                            </tr>
                            <tr>
                                <td>Online / Temple Puja</td>
                                <td>After Sankalp is performed</td>
                                <td>Non-refundable (prasad delivery fee refunded if not shipped)</td>
                            </tr>
                            <tr>
                                <td>Astrology / Kundli Matching</td>
                                <td>12+ hours before consultation</td>
                                <td>100% refund or free reschedule</td>
                            </tr>
                            <tr>
                                <td>Events / Katha &amp; Pilgrimage</td>
                                <td>7+ days before event/yatra start</td>
                                <td>85% refund (15% reservation/admin charge)</td>
                            </tr>
                            <tr>
                                <td>Puja Samagri &amp; Products</td>
                                <td>Before dispatch</td>
                                <td>100% refund</td>
                            </tr>
                        </tbody>
                    </table>
                    </div>

                    <h2>2. Provider or Platform Cancellations</h2>
                    <p>
                        If a verified Pandit, Astrologer, Temple, or Organizer cannot fulfill a confirmed booking due
                        to unforeseen circumstances, we will first offer an equivalent verified replacement or alternate
                        slot. If neither works for you, you are eligible for a <strong>100% full refund</strong>.
                    </p>

                    <h2>3. Refund Status Flow</h2>
                    <ol>
                        <li>
                            <strong>Cancellation Requested:</strong> You cancel from{" "}
                            <Link href={withLang(lang, "/account")}>My Account</Link> (for new bookings) or via our{" "}
                            <Link href={withLang(lang, "/support")}>Support Desk</Link>.
                        </li>
                        <li>
                            <strong>Cancelled / Refund Initiated:</strong> Status updates on{" "}
                            <Link href={withLang(lang, "/track-booking")}>Track Booking</Link> once our team verifies
                            eligibility (typically within 24–48 business hours).
                        </li>
                        <li>
                            <strong>Gateway Processing:</strong> Approved refunds are issued back to the original
                            payment method (UPI / Card / Net Banking) within <strong>5–7 business days</strong>{" "}
                            depending on your bank.
                        </li>
                        <li>
                            <strong>Refund Completed:</strong> Confirmation is shared via email/WhatsApp and reflected
                            in your payment status.
                        </li>
                    </ol>

                    <h2>4. Non-Refundable Items</h2>
                    <ul>
                        <li>Temple Pujas or rituals already completed with devotee Sankalp.</li>
                        <li>Opened, used, or perishable sacred items and Temple Prasad once dispatched.</li>
                        <li>Written Kundli reports already prepared and delivered.</li>
                    </ul>

                    <h2>5. Need Assistance?</h2>
                    <p>
                        Please share your booking reference ID via our{" "}
                        <Link href={withLang(lang, "/support")}>Help &amp; Support</Link> page or check live progress on{" "}
                        <Link href={withLang(lang, "/track-booking")}>Track Booking</Link>.
                    </p>
                </article>
                </div>
            </main>
        </>
    );
}
