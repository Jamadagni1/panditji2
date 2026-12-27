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
        "/privacy",
        "Privacy Policy & Data Retention | Panditji Seva",
        "How Panditji Seva protects customer privacy, Kundli data, OTP login details, data retention, and account deletion requests."
    );
}

export default async function PrivacyPage({ params }: { params: Promise<{ lang: string }> }) {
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
                        <i className="fas fa-shield-alt" aria-hidden="true"></i>{" "}
                        {bi("गोपनीयता नीति", "Privacy & Security")}
                    </span>
                    <h1 className="mp-title">{bi("गोपनीयता नीति एवं डेटा रिटेंशन", "Privacy Policy & Data Retention")}</h1>
                    <p className="mp-subtitle">{bi("अंतिम अपडेट: दिसंबर 2026", "Last updated: December 2026")}</p>
                </section>

                <article className="mp-prose">
                    <h2>1. Our Commitment to Privacy</h2>
                    <p>
                        Panditji Seva respects your privacy and follows the principle of{" "}
                        <strong>limited use of customer private information</strong>. We collect only the information
                        necessary to deliver your requested spiritual services, fulfill orders, verify partners, and
                        meet applicable Indian legal obligations (including the Digital Personal Data Protection Act,
                        2023).
                    </p>

                    <h2>2. Information We Collect</h2>
                    <ul>
                        <li>
                            <strong>Account &amp; OTP Data:</strong> Name, email address, mobile number, preferred
                            language, and authentication session tokens used for secure login and OTP verification.
                        </li>
                        <li>
                            <strong>Booking &amp; Delivery Data:</strong> Puja type, city, service address, preferred
                            date/time slot, Gotra/Sankalp details for temple rituals, and shipping addresses for Puja
                            Samagri or Temple Prasad.
                        </li>
                        <li>
                            <strong>Kundli &amp; Astrology Details (Strictly Protected):</strong> Birth name, date of
                            birth, birth time, and birth place shared for Janam Patri or Marriage Matching consultations.
                        </li>
                        <li>
                            <strong>Vendor KYC Data:</strong> Identity documents, contact details, qualifications, and
                            bank payout details collected solely for partner verification and settlements.
                        </li>
                        <li>
                            <strong>Audit &amp; Support Logs:</strong> Login timestamps, critical booking/status actions,
                            and support enquiries kept for security and dispute resolution.
                        </li>
                    </ul>

                    <h2>3. Special Protection for Kundli Privacy</h2>
                    <p>
                        Kundli se judi private information secure rakhi jayegi aur sirf required permission ke saath use
                        hogi. Birth details submitted for personal Kundli or Marriage Matching are never published
                        publicly, never sold, and are shared only with the specific verified astrologer assigned to
                        your consultation for completing the requested reading.
                    </p>

                    <h2>4. Limited Use &amp; Sharing</h2>
                    <p>
                        We do not sell or rent personal data to third-party advertisers. Information is shared strictly
                        on a need-to-know basis with: (a) your assigned verified Pandit, Astrologer, Temple, or Seller;
                        (b) logistics partners delivering Prasad/Samagri; (c) authorized payment gateways when online
                        payments are enabled; and (d) legal authorities when required by Indian law.
                    </p>

                    <h2>5. Security Safeguards</h2>
                    <ul>
                        <li>Encrypted HTTPS transport across all customer, vendor, and admin routes.</li>
                        <li>Secure OTP / authenticated sessions and role-based access control separating customer, vendor, and admin permissions.</li>
                        <li>Restricted storage for sensitive documents, API secrets, and payment credentials.</li>
                        <li>Regular database backups and audit logging of login and important administrative activities.</li>
                    </ul>

                    <h2>6. Data Retention Policy</h2>
                    <div className="mp-table-wrap" style={{ marginTop: 10 }}>
                    <table className="mp-table">
                        <thead>
                            <tr>
                                <th>Data Category</th>
                                <th>Retention Period</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td>Account profile &amp; saved preferences</td>
                                <td>Until account deletion is requested</td>
                            </tr>
                            <tr>
                                <td>Kundli / birth consultation details</td>
                                <td>Up to 90 days after service completion or earlier on deletion request</td>
                            </tr>
                            <tr>
                                <td>Booking records, invoices &amp; payment logs</td>
                                <td>As required under Indian tax/accounting law (typically up to 8 years)</td>
                            </tr>
                            <tr>
                                <td>Support enquiries &amp; complaint tickets</td>
                                <td>Up to 24 months after ticket closure</td>
                            </tr>
                            <tr>
                                <td>Security &amp; admin audit logs</td>
                                <td>Up to 18 months for fraud prevention and compliance</td>
                            </tr>
                        </tbody>
                    </table>
                    </div>

                    <h2>7. Your Right to Account Deletion</h2>
                    <p>
                        You may request deletion of your account and personal information (including private Kundli
                        data) at any time from your{" "}
                        <Link href={withLang(lang, "/account")}>My Account</Link> page under{" "}
                        <strong>Account Deletion Request</strong>, or by contacting our{" "}
                        <Link href={withLang(lang, "/support")}>Support Desk</Link>. Upon verification, we process
                        deletion requests within 30 days, retaining only records legally mandated for accounting,
                        dispute resolution, or fraud prevention.
                    </p>

                    <h2>8. Cookies &amp; Analytics</h2>
                    <p>
                        We use essential cookies for authentication sessions and language preferences. Where enabled,
                        analytics tools (such as Google Analytics / Search Console) help us understand aggregate page
                        usage and improve mobile performance without exposing sensitive Kundli or payment data.
                    </p>

                    <h2>9. Grievance Officer &amp; Contact</h2>
                    <p>
                        For privacy concerns, data access requests, or deletion follow-ups, please reach out via our{" "}
                        <Link href={withLang(lang, "/contact")}>Contact Us</Link> or{" "}
                        <Link href={withLang(lang, "/support")}>Help &amp; Support</Link> page.
                    </p>
                </article>
                </div>
            </main>
        </>
    );
}
