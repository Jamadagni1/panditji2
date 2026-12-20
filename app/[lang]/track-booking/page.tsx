import type { Metadata } from "next";
import { pageMetadata } from "@/lib/i18n/metadata";
import "../marketplace.css";
import TrackBookingPage from "@/components/commerce/TrackBookingPage";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata(
        (await params).lang,
        "/track-booking",
        "बुकिंग ट्रैक करें | Track Booking — Panditji Seva",
        "अपनी बुकिंग रेफरेंस आईडी और मोबाइल के अंतिम 4 अंकों से लाइव स्थिति देखें।"
    );
}

export default function Page() {
    return <TrackBookingPage />;
}
