import type { Metadata } from "next";
import "./globals.css";
import { LangProvider } from "@/lib/lang";
import Particles from "@/components/Particles";

export const metadata: Metadata = {
    title: "पंडितजी सेवा | Divine Rituals | Reaching your place in an hour 2026",
    description: "प्रमाणित ब्राह्मणों द्वारा घर पर या लाइव वैदिक पूजा सेवा।"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="hi">
            <head>
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
                <link
                    href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=Noto+Sans+Devanagari:wght@400;500;700&display=swap"
                    rel="stylesheet"
                />
            </head>
            <body>
                <LangProvider>
                    <Particles />
                    {children}
                </LangProvider>
            </body>
        </html>
    );
}
