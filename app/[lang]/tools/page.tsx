import type { Metadata } from "next";
import { pageMetadata } from "@/lib/i18n/metadata";
import "./tools.css";
import ToolsPage from "@/components/tools/ToolsPage";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata((await params).lang, "/tools", "पूजा टूल्स व गाइड | Panditji Seva");
}

export default function Page() {
    return <ToolsPage />;
}
