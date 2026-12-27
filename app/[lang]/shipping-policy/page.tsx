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
        "/shipping-policy",
        "Shipping & Delivery Policy | Panditji Seva",
        "Shipping timelines, delivery charges, tracking, and packaging policy for Puja Samagri and Temple Prasad across India."
    );
}

export default async function ShippingPolicyPage({ params }: { params: Promise<{ lang: string }> }) {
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
                        <i className="fas fa-truck" aria-hidden="true"></i>{" "}
                        {bi("शिपिंग एवं डिलीवरी", "Shipping Policy")}
                    </span>
                    <h1 className="mp-title">{bi("शिपिंग एवं डिलीवरी नीति", "Shipping & Delivery Policy")}</h1>
                    <p className="mp-subtitle">
                        {bi("पूजा सामग्री एवं मंदिर प्रसाद की डिलीवरी के लिए — अंतिम अपडेट: दिसंबर 2026", "For Puja Samagri, sacred products & Temple Prasad — Last updated: December 2026")}
                    </p>
                </section>

                <article className="mp-prose">
                    <h2>1. Serviceable Locations</h2>
                    <p>
                        We ship Puja Samagri kits, sacred essentials, and Temple Prasad across serviceable pincodes in
                        India through trusted courier and postal partners. Please verify your complete delivery address
                        and 6-digit pincode at checkout.
                    </p>

                    <h2>2. Order Processing &amp; Dispatch</h2>
                    <ul>
                        <li>
                            <strong>Puja Samagri &amp; Products:</strong> Orders are processed and packed within{" "}
                            <strong>1–2 business days</strong> after order confirmation.
                        </li>
                        <li>
                            <strong>Temple Prasad:</strong> Dispatched within <strong>2–4 business days</strong> after
                            your Online/Temple Puja Sankalp is completed, subject to temple schedules and festivals.
                        </li>
                        <li>
                            During major festivals (Diwali, Navratri, Mahashivratri, Shravan), dispatch may take an
                            additional 1–2 business days.
                        </li>
                    </ul>

                    <h2>3. Estimated Delivery Timelines</h2>
                    <div className="mp-table-wrap" style={{ marginTop: 10 }}>
                    <table className="mp-table">
                        <thead>
                            <tr>
                                <th>Destination</th>
                                <th>Estimated Delivery</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td>Metro cities (Delhi NCR, Mumbai, Bengaluru, Hyderabad, Pune, Kolkata, Chennai)</td>
                                <td>3–5 business days after dispatch</td>
                            </tr>
                            <tr>
                                <td>Tier-2 &amp; Tier-3 cities</td>
                                <td>5–7 business days after dispatch</td>
                            </tr>
                            <tr>
                                <td>Remote / North-East / Hill pincodes</td>
                                <td>7–10 business days after dispatch</td>
                            </tr>
                        </tbody>
                    </table>
                    </div>

                    <h2>4. Delivery Charges</h2>
                    <ul>
                        <li>
                            <strong>Standard Delivery (Products &amp; Samagri):</strong> ₹49 flat delivery fee on
                            orders below ₹999.
                        </li>
                        <li>
                            <strong>Free Shipping:</strong> Orders with product subtotal of ₹999 or above qualify for
                            free standard delivery.
                        </li>
                        <li>
                            <strong>Temple Prasad Add-on:</strong> Applicable prasad packing and courier charges are
                            displayed clearly on the Online Puja package before confirmation.
                        </li>
                    </ul>

                    <h2>5. Packaging &amp; Sacred Handling</h2>
                    <p>
                        All Samagri kits and Prasad boxes are sealed hygienically and handled with care to prevent
                        leakage or transit damage. Fragile items (brass diyas, idols, kalash) are packed with
                        protective cushioning.
                    </p>

                    <h2>6. Tracking &amp; Damaged Shipments</h2>
                    <p>
                        Once dispatched, tracking details are shared via SMS/WhatsApp or email. If your package
                        arrives damaged, tampered with, or missing an item, please report it within{" "}
                        <strong>48 hours of delivery</strong> with clear photos via our{" "}
                        <Link href={withLang(lang, "/support")}>Help &amp; Support</Link> page so we can arrange a
                        replacement or resolution under our{" "}
                        <Link href={withLang(lang, "/refund-policy")}>Refund &amp; Cancellation Policy</Link>.
                    </p>

                    <h2>7. Non-Returnable Items</h2>
                    <p>
                        Due to the sacred and perishable nature of Temple Prasad, opened incense/oils, and customized
                        Puja Samagri kits, returns are accepted only in cases of wrong item delivered or verified
                        transit damage.
                    </p>
                </article>
                </div>
            </main>
        </>
    );
}
