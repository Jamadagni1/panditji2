"use client";
import { useEffect, useState } from "react";
import Link from "@/components/LocalLink";
import Reveal from "@/components/Reveal";
import SubNavbar from "@/components/SubNavbar";
import { useLang } from "@/lib/lang";
import { Lang, Tr, localeOf } from "@/lib/i18n/config";
import SiteImage from "@/components/gallery/SiteImage";
import { WHATSAPP_NUMBER } from "@/lib/utils";
import { useCart } from "@/lib/cart";
import { SAMAGRI_KITS, type SamagriKit } from "./samagri-data";

const formatPrice = (lang: Lang, pricePaise: number) =>
    new Intl.NumberFormat(localeOf(lang)).format(Math.round(pricePaise / 100));

function orderSamagri(tr: Tr, lang: Lang, item: SamagriKit) {
    let msg = tr('नमस्ते! मुझे "{item}" (₹ {price}) ऑर्डर करनी है। कृपया उपलब्धता बताएं।', {
        item: tr(item.name),
        price: formatPrice(lang, item.pricePaise)
    });
    if (lang !== "en") {
        const kit = item.img.replace("-kit.jpg", "");
        msg += `\n\n---\nEnglish summary: Samagri order, kit no. ${item.no} (${kit}), price INR ${Math.round(item.pricePaise / 100)}. Please confirm availability.`;
    }
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
}

export default function SamagriPage() {
    const { lang, tr } = useLang();
    const { addItem } = useCart();
    const [addedId, setAddedId] = useState<string | null>(null);

    useEffect(() => {
        if (!addedId) return;
        const timer = window.setTimeout(() => setAddedId(null), 2500);
        return () => window.clearTimeout(timer);
    }, [addedId]);

    const handleAddToCart = (item: SamagriKit) => {
        addItem({
            id: item.id,
            kind: "product",
            name: tr(item.name),
            subtitle: tr(item.tag),
            pricePaise: item.pricePaise,
            qty: 1,
            href: "/samagri"
        });
        setAddedId(item.id);
    };

    return (
        <div className="samagri-page">
            <Reveal />
            <SubNavbar>
                <li><Link className="nav-link" href="/gallery"><i className="fas fa-images"></i> {tr("इमेज गैलरी")}</Link></li>
                <li><Link className="nav-link" href="/"><i className="fas fa-arrow-left"></i> {tr("होम वापस जाएं")}</Link></li>
            </SubNavbar>

            <section className="section samagri-section">
                <div className="container">
                    <div className="section-header">
                        <h1 className="section-title">{tr("शुद्ध")} <span className="samagri-accent">{tr("पूजा सामग्री")}</span></h1>
                        <p className="section-subtitle">{tr("बाज़ार की मिलावट से दूर, वैदिक ग्रंथों के अनुसार तैयार की गई 100% शुद्ध और संपूर्ण 10 प्रकार की पूजा सामग्री किट्स सीधे आपके घर।")}</p>
                    </div>

                    <div className="samagri-grid">
                        {SAMAGRI_KITS.map((item) => (
                            <div key={item.id} className="samagri-card">
                                <SiteImage imgKey={item.img} alt={tr(item.alt)} className="samagri-img" />
                                <div className="samagri-body">
                                    <span className="puja-tag">{tr(item.tag)}</span>
                                    <h3>{`${new Intl.NumberFormat(localeOf(lang)).format(item.no)}. ${tr(item.name)}`}</h3>
                                    <p>{tr(item.desc)}</p>
                                    <div className="samagri-price">₹ {formatPrice(lang, item.pricePaise)}</div>
                                    <button
                                        type="button"
                                        className="book-btn samagri-btn"
                                        aria-live="polite"
                                        onClick={() => handleAddToCart(item)}
                                    >
                                        <i className="fas fa-cart-plus"></i>{" "}
                                        {addedId === item.id ? tr("कार्ट में जुड़ गया!") : tr("कार्ट में जोड़ें")}
                                    </button>
                                    <button
                                        type="button"
                                        className="tool-tab samagri-btn"
                                        onClick={() => orderSamagri(tr, lang, item)}
                                    >
                                        <i className="fab fa-whatsapp"></i> {tr("WhatsApp पर ऑर्डर करें")}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>
        </div>
    );
}
