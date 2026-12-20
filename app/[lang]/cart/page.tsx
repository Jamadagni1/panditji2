import type { Metadata } from "next";
import { pageMetadata } from "@/lib/i18n/metadata";
import "../marketplace.css";
import CartPage from "@/components/commerce/CartPage";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata(
        (await params).lang,
        "/cart",
        "कार्ट | Cart — Panditji Seva",
        "अपनी चुनी हुई पूजा सेवाएं, सामग्री और पैकेज की समीक्षा करें, कूपन लागू करें और चेकआउट पर जाएं।"
    );
}

export default function Page() {
    return <CartPage />;
}
