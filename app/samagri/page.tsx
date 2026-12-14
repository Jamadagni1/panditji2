import type { Metadata } from "next";
import "./samagri.css";
import SamagriPage from "@/components/samagri/SamagriPage";

export const metadata: Metadata = {
    title: "शुद्ध पूजा सामग्री | Panditji Seva"
};

export default function Page() {
    return <SamagriPage />;
}
