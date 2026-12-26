import type { Metadata } from "next";
import { pageMetadata } from "@/lib/i18n/metadata";
import "../marketplace.css";
import "./checkout.css";
import CheckoutPage from "@/components/commerce/CheckoutPage";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata(
        (await params).lang,
        "/checkout",
        "चेकआउट एवं भुगतान | Checkout — Panditji Seva",
        "अपना पता दर्ज करें, कूपन सत्यापित करें और सुरक्षित रूप से अपना ऑर्डर बुक करें।"
    );
}

export default function Page() {
    return <CheckoutPage />;
}
