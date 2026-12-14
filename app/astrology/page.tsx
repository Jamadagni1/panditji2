import type { Metadata } from "next";
import "./astrology.css";
import AstrologyPage from "@/components/astrology/AstrologyPage";

export const metadata: Metadata = {
    title: "ज्योतिष परामर्श एवं कुंडली मार्गदर्शन | Panditji Seva"
};

export default function Page() {
    return <AstrologyPage />;
}
