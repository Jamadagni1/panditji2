"use client";
import { useLang } from "@/lib/lang";
import { sectionLinkProps } from "@/lib/utils";
import { FOOTER_LINKS } from "./home/data";
import { useLocalized } from "./home/localize";
import { useSiteConfig } from "@/lib/site-config";

export default function Footer() {
    const { t } = useLang();
    const L = useLocalized();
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
                    <h3 id="footer_links_title">{t("footer_links_title", "त्वरित लिंक")}</h3>
                    <ul>
                        {FOOTER_LINKS.map(([sectionId, fallback], i) => (
                            <li key={sectionId}>
                                <a {...sectionLinkProps(sectionId)} className="f_link">{L("f_links", i, fallback)}</a>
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
