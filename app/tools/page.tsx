import type { Metadata } from "next";
import "./tools.css";
import ToolsPage from "@/components/tools/ToolsPage";

export const metadata: Metadata = {
    title: "पूजा टूल्स व गाइड | Panditji Seva"
};

export default function Page() {
    return <ToolsPage />;
}
