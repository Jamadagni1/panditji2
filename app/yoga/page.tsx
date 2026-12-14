import type { Metadata } from "next";
import "./yoga.css";
import YogaPage from "@/components/yoga/YogaPage";

export const metadata: Metadata = {
    title: "पर्सनल योग एवं ध्यान केंद्र | Panditji Seva"
};

export default function Page() {
    return <YogaPage />;
}
