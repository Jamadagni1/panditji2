import type { Metadata } from "next";
import { pageMetadata } from "@/lib/i18n/metadata";
import "./samagri.css";
import SamagriPage from "@/components/samagri/SamagriPage";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata((await params).lang, "/samagri", "शुद्ध पूजा सामग्री | Panditji Seva");
}

export default function Page() {
    return <SamagriPage />;
}
