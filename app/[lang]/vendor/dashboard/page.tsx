import type { Metadata } from "next";
import { pageMetadata } from "@/lib/i18n/metadata";
import "../../marketplace.css";
import VendorDashboard from "@/components/vendor/VendorDashboard";

export async function generateMetadata({
    params
}: {
    params: Promise<{ lang: string }>;
}): Promise<Metadata> {
    const base = await pageMetadata(
        (await params).lang,
        "/vendor/dashboard",
        "वेंडर डैशबोर्ड | Panditji Seva",
        "अपनी बुकिंग्स, प्रोफ़ाइल, सेवा क्षेत्र, कमाई और भुगतान रिकॉर्ड प्रबंधित करें।"
    );
    return {
        ...base,
        robots: { index: false, follow: false }
    };
}

export default function Page() {
    return <VendorDashboard />;
}
