"use client";
import Link from "@/components/LocalLink";
import { useLang } from "@/lib/lang";
import { useSiteConfig } from "@/lib/site-config";

const SERVICE_LINKS: [string, string, string][] = [
    ["/pandit-booking", "more_pandit_booking", "पंडित बुकिंग"],
    ["/online-puja", "more_online_puja", "ऑनलाइन व मंदिर पूजा"],
    ["/kundli-matching", "footer_kundli", "कुंडली व विवाह मिलान"],
    ["/events", "footer_events", "कथा व धार्मिक आयोजन"],
    ["/pilgrimage", "footer_pilgrimage", "तीर्थ यात्रा व दर्शन"],
    ["/courses", "more_courses", "धार्मिक शिक्षा व ऑनलाइन कक्षाएं"],
    ["/services", "more_services", "सभी सेवाएं"],
    ["/categories", "more_categories", "सभी श्रेणियां"]
];

const CUSTOMER_PARTNER_LINKS: [string, string, string][] = [
    ["/about", "more_about", "हमारे बारे में"],
    ["/track-booking", "more_track_booking", "बुकिंग ट्रैक करें"],
    ["/cart", "more_cart", "कार्ट"],
    ["/become-a-partner", "footer_become_partner", "पार्टनर बनें"],
    ["/pandit-register", "footer_pandit_register", "पंडित पंजीकरण"],
    ["/vendor", "more_vendor", "वेंडर रजिस्ट्रेशन"]
];

const SUPPORT_LEGAL_LINKS: [string, string, string][] = [
    ["/contact", "footer_contact_page", "संपर्क करें"],
    ["/support", "footer_support", "सहायता व शिकायत"],
    ["/faq", "footer_faq", "सामान्य प्रश्न (FAQ)"],
    ["/terms", "footer_terms", "नियम व शर्तें"],
    ["/privacy", "footer_privacy", "गोपनीयता नीति"],
    ["/refund-policy", "footer_refund", "रिफंड नीति"],
    ["/shipping-policy", "footer_shipping", "शिपिंग व डिलीवरी"]
];

export default function Footer() {
    const { t } = useLang();
    const config = useSiteConfig();

    return (
        <footer className="footer">
            <div className="container footer-grid">
                <div className="footer-brand">
                    <div className="logo">
                        <i className="fas fa-om"></i> <span id="footer_brand_name">{t("footer_brand_name", "पंडितजी सेवा")}</span>
                    </div>
                    <p id="footer_p">{t("footer_p", "हमारा उद्देश्य शुद्ध वैदिक रीति-रिवाज और पूर्ण निष्ठा के साथ आपके घर में सकारात्मक ऊर्जा का संचार करना है।")}</p>
                    <div className="social-links">
                        <a href={config.facebook} aria-label="Facebook"><i className="fab fa-facebook-f"></i></a>
                        <a href={config.instagram} aria-label="Instagram"><i className="fab fa-instagram"></i></a>
                        <a href={config.youtube} aria-label="YouTube"><i className="fab fa-youtube"></i></a>
                        <a href={`https://wa.me/${config.whatsapp}`} aria-label="WhatsApp"><i className="fab fa-whatsapp"></i></a>
                    </div>
                </div>

                <div className="footer-links">
                    <h3 id="footer_services_title">{t("footer_services_title", "सेवाएं")}</h3>
                    <ul>
                        {SERVICE_LINKS.map(([href, id, fallback]) => (
                            <li key={href}>
                                <Link href={href} className="f_link">{t(id, fallback)}</Link>
                            </li>
                        ))}
                    </ul>
                </div>

                <div className="footer-links">
                    <h3 id="footer_partners_title">{t("footer_partners_title", "ग्राहक व पार्टनर")}</h3>
                    <ul>
                        {CUSTOMER_PARTNER_LINKS.map(([href, id, fallback]) => (
                            <li key={href}>
                                <Link href={href} className="f_link">{t(id, fallback)}</Link>
                            </li>
                        ))}
                    </ul>
                </div>

                <div className="footer-links">
                    <h3 id="footer_support_title">{t("footer_support_title", "सहायता व नीतियां")}</h3>
                    <ul>
                        {SUPPORT_LEGAL_LINKS.map(([href, id, fallback]) => (
                            <li key={href}>
                                <Link href={href} className="f_link">{t(id, fallback)}</Link>
                            </li>
                        ))}
                    </ul>
                </div>

                <div className="footer-contact">
                    <h3 id="footer_contact_title">{t("footer_contact_title", "संपर्क करें")}</h3>
                    <p><i className="fas fa-map-marker-alt"></i> <span id="f_address">{t("f_address", "हैदराबाद, तेलङ्गाना 500032")}</span></p>
                    <p><i className="fas fa-phone"></i> {config.phone_display}</p>
                    <p><i className="fas fa-envelope"></i> {config.email}</p>
                </div>
            </div>
            <div className="footer-bottom">
                <p id="footer_copyright">{t("footer_copyright", "© 2026 पंडितजी सेवा | सर्वाधिकार सुरक्षित | Designed with sk techno")}</p>
            </div>
        </footer>
    );
}
