import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "../globals.css";
import { LangProvider } from "@/lib/lang";
import { SiteConfigProvider } from "@/lib/site-config";
import { CartProvider } from "@/lib/cart";
import Footer from "@/components/Footer";
import MobileBar from "@/components/MobileBar";
import Analytics from "@/components/home/Analytics";
import { getSiteConfig, getTextOverrides } from "@/lib/content";
import { LANGS, dirOf, isLang, langInfo } from "@/lib/i18n/config";
import { loadDictionary } from "@/lib/i18n/load";
import { pageMetadata } from "@/lib/i18n/metadata";

type Props = { params: Promise<{ lang: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => LANGS.map((l) => ({ lang: l.code }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { lang } = await params;
    const site = process.env.NEXT_PUBLIC_SITE_URL;
    const verification = process.env.GOOGLE_SITE_VERIFICATION?.trim();
    return {
        ...(site && { metadataBase: new URL(site) }),
        ...(verification && { verification: { google: verification } }),
        ...(await pageMetadata(lang, "/", "पंडितजी सेवा | Divine Rituals | Reaching your place in an hour 2026", "प्रमाणित ब्राह्मणों द्वारा घर पर या लाइव वैदिक पूजा सेवा।"))
    };
}

export default async function RootLayout({ children, params }: Props & { children: React.ReactNode }) {
    const { lang } = await params;
    if (!isLang(lang)) notFound();
    const [base, config, overrides] = await Promise.all([loadDictionary(lang), getSiteConfig(), getTextOverrides(lang)]);
    const dict = { ...base, ...overrides }; // admin text edits win over the built-in dictionary
    const localBusiness = {
        "@context": "https://schema.org",
        "@type": "LocalBusiness",
        name: "Panditji Seva",
        ...(process.env.NEXT_PUBLIC_SITE_URL && { url: process.env.NEXT_PUBLIC_SITE_URL }),
        telephone: config.phone_tel,
        email: config.email,
        areaServed: { "@type": "Country", name: "India" }
    };

    return (
        <html lang={lang} dir={dirOf(lang)} style={{ "--script-font": `'${langInfo(lang).font}'` } as React.CSSProperties}>
            <head>
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
                <link
                    href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Noto+Sans+Devanagari:wght@400;500;600;700&family=Noto+Serif+Devanagari:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
                    rel="stylesheet"
                />
            </head>
            <body>
                <LangProvider lang={lang} dict={dict}>
                    <SiteConfigProvider config={config}>
                        <CartProvider>
                            {children}
                            <Footer />
                            <MobileBar />
                        </CartProvider>
                    </SiteConfigProvider>
                </LangProvider>
                <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusiness).replace(/</g, "\\u003c") }} />
                <Analytics />
            </body>
        </html>
    );
}
