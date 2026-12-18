"use client";
import { useCallback, useState } from "react";
import BookingForm from "@/components/BookingForm";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import Hero from "@/components/home/Hero";
import Pandits from "@/components/home/Pandits";
import PujaPaath from "@/components/home/PujaPaath";
import Sanskaars from "@/components/home/Sanskaars";
import VideoBg from "@/components/home/VideoBg";
import { scrollToSection } from "@/lib/utils";
import { HomeContentProvider } from "@/lib/site-config";
import type { HomeContent } from "@/lib/site-config-defaults";

export default function HomePage({ content }: { content: HomeContent }) {
    const [pooja, setPooja] = useState("");

    /** Port of script.js bookSpecificPooja(): scroll to booking and preselect the pooja. */
    const bookPooja = useCallback((title: string) => {
        scrollToSection("booking");
        setPooja(title);
    }, []);

    return (
        <HomeContentProvider content={content}>
            <VideoBg />
            <Navbar />
            <Hero />
            <PujaPaath onBook={bookPooja} />
            <Sanskaars />
            <Pandits />
            <BookingForm pooja={pooja} onPoojaChange={setPooja} />
            <Footer />
        </HomeContentProvider>
    );
}
