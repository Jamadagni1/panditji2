import type { Metadata } from "next";
import { pageMetadata } from "@/lib/i18n/metadata";
import "../marketplace.css";
import VendorRegisterPage from "@/components/vendor/VendorRegisterPage";

export async function generateMetadata({
    params
}: {
    params: Promise<{ lang: string }>;
}): Promise<Metadata> {
    return pageMetadata(
        (await params).lang,
        "/vendor",
        "पार्टनर बनें — वेंडर रजिस्ट्रेशन | Panditji Seva",
        "पंडित, ज्योतिषी, मंदिर, योग प्रशिक्षक, आचार्य, पूजा सामग्री विक्रेता और इवेंट आयोजक के रूप में पंजीकरण करें।"
    );
}

export default function Page() {
    return <VendorRegisterPage />;
}
