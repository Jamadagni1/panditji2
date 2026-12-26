import Script from "next/script";

const GA_ID_RE = /^G-[A-Z0-9]{4,12}$/;

/** Google Analytics 4. Renders only when NEXT_PUBLIC_GA_ID is a valid G-XXXX id. */
export default function Analytics() {
    const id = process.env.NEXT_PUBLIC_GA_ID?.trim() ?? "";
    if (!GA_ID_RE.test(id)) return null;
    return (
        <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${id}`} strategy="afterInteractive" />
            <Script id="ga-init" strategy="afterInteractive">
                {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${id}');`}
            </Script>
        </>
    );
}
