import type { Metadata } from "next";
import { pageMetadata } from "@/lib/i18n/metadata";
import "./books.css";
import { getBooks } from "@/lib/content";
import BooksPage from "@/components/books/BooksPage";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata((await params).lang, "/books", "धर्म ग्रंथ एवं शास्त्र संग्रह | Panditji Seva");
}

export default async function Page() {
    return <BooksPage items={await getBooks()} />;
}
