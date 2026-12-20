import type { Metadata } from "next";
import { pageMetadata } from "@/lib/i18n/metadata";
import "./pandit-booking.css";
import PanditBookingPage from "@/components/pandit-booking/PanditBookingPage";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata(
        (await params).lang,
        "/pandit-booking",
        "पंडित बुकिंग | Panditji Seva",
        "सत्यापित वैदिक पंडित बुक करें — शहर, भाषा और समय के अनुसार पूजा चुनें।"
    );
}

export default function Page() {
    return <PanditBookingPage />;
}
