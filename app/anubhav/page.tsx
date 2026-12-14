import type { Metadata } from "next";
import "./anubhav.css";
import AnubhavPage from "@/components/anubhav/AnubhavPage";

export const metadata: Metadata = {
    title: "वैदिक अनुभव एवं शास्त्र स्पष्टता केंद्र | Panditji Seva"
};

export default function Page() {
    return <AnubhavPage />;
}
