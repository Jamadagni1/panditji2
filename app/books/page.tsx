import type { Metadata } from "next";
import "./books.css";
import BooksPage from "@/components/books/BooksPage";

export const metadata: Metadata = {
    title: "धर्म ग्रंथ एवं शास्त्र संग्रह | Panditji Seva"
};

export default function Page() {
    return <BooksPage />;
}
