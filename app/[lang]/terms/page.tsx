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
        "/terms",
        "Terms & Conditions | Panditji Seva",
        "Terms and conditions governing use of the Panditji Seva spiritual services marketplace in India."
    );
}

export default async function TermsPage({ params }: { params: Promise<{ lang: string }> }) {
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
                        <i className="fas fa-file-contract" aria-hidden="true"></i>{" "}
                        {bi("नियम एवं शर्तें", "Legal")}
                    </span>
                    <h1 className="mp-title">{bi("नियम एवं शर्तें (Terms & Conditions)", "Terms & Conditions")}</h1>
                    <p className="mp-subtitle">{bi("अंतिम अपडेट: दिसंबर 2026", "Last updated: December 2026")}</p>
                </section>

                <article className="mp-prose">
                    <h2>1. Platform Role</h2>
                    <p>
                        Panditji Seva (&ldquo;Platform&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;) operates an online
                        marketplace connecting devotees and customers across India with independent verified service
                        providers including Pandits, Astrologers, Temples, Yoga Trainers, Religious Teachers, Event
                        Organizers, Pilgrimage Operators, and Puja Product Sellers. Online services are available
                        across India; local Pandit Booking is offered only in cities where sufficient verified Pandits
                        are available.
                    </p>

                    <h2>2. Eligibility &amp; Accounts</h2>
                    <p>
                        You must be at least 18 years old or use the Platform under supervision of a parent/guardian.
                        You agree to provide accurate name, mobile number, email, and address details, and to keep your
                        login credentials and OTPs confidential. You are responsible for all activity occurring under
                        your account.
                    </p>

                    <h2>3. Bookings, Pricing &amp; Payments</h2>
                    <ul>
                        <li>
                            Prices shown on listings are indicative starting prices or package rates in Indian Rupees
                            (INR) inclusive or exclusive of samagri/prasad/delivery as stated on the service detail page.
                        </li>
                        <li>
                            A booking request moves through defined statuses: Booking Requested, Payment Confirmed,
                            Provider Assigned, Accepted, Service Scheduled, Service Completed, or Cancelled / Refund
                            Initiated.
                        </li>
                        <li>
                            Online payments, when enabled, are processed through authorized payment gateways supporting
                            UPI, Debit Card, Credit Card, and Net Banking. Until gateway checkout is active, requests
                            are recorded as unpaid requests confirmed via our team.
                        </li>
                    </ul>

                    <h2>4. Service Provider Conduct &amp; Verification</h2>
                    <p>
                        Every service provider undergoes an administrative review and approval process prior to being
                        listed. However, ritual traditions and personal spiritual beliefs vary by region and community.
                        While we strive to maintain high service standards, astrological consultations and spiritual
                        guidance are offered for traditional/personal insight and are not substitutes for medical,
                        legal, or financial advice.
                    </p>

                    <h2>5. Cancellations, Refunds &amp; Delivery</h2>
                    <p>
                        Cancellations and refunds are governed by our{" "}
                        <Link href={withLang(lang, "/refund-policy")}>Refund &amp; Cancellation Policy</Link>. Physical
                        Puja Samagri and Temple Prasad shipments are governed by our{" "}
                        <Link href={withLang(lang, "/shipping-policy")}>Shipping &amp; Delivery Policy</Link>.
                    </p>

                    <h2>6. Acceptable Use &amp; Intellectual Property</h2>
                    <p>
                        You may not misuse the Platform, submit false bookings, harass providers or support staff,
                        scrape content, or attempt to bypass authentication and security controls. All Platform logos,
                        text, design, and software remain the intellectual property of Panditji Seva or its licensors.
                    </p>

                    <h2>7. Limitation of Liability</h2>
                    <p>
                        To the maximum extent permitted under applicable Indian law, Panditji Seva&rsquo;s liability for
                        any claim arising out of a booking shall not exceed the amount actually paid by you for that
                        specific booking. We are not liable for indirect, incidental, or consequential damages, or for
                        delays caused by force majeure events (weather, temple closures, network outages, carrier
                        disruptions).
                    </p>

                    <h2>8. Governing Law &amp; Dispute Resolution</h2>
                    <p>
                        These Terms are governed by the laws of India. Any dispute not resolved amicably through our{" "}
                        <Link href={withLang(lang, "/support")}>Help &amp; Support</Link> grievance desk shall be
                        subject to the exclusive jurisdiction of the competent courts in Jaipur, Rajasthan, India.
                    </p>

                    <h2>9. Changes &amp; Contact</h2>
                    <p>
                        We may update these Terms periodically to reflect service or legal changes. Continued use of
                        the Platform after updates constitutes acceptance. For questions, please visit our{" "}
                        <Link href={withLang(lang, "/contact")}>Contact Us</Link> page.
                    </p>
                </article>
                </div>
            </main>
        </>
    );
}
