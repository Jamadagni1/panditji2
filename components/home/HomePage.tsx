"use client";
import { useCallback, useState } from "react";
import BookingForm from "@/components/BookingForm";
import Navbar from "@/components/Navbar";
import ExploreStrip from "@/components/home/ExploreStrip";
import Hero from "@/components/home/Hero";
import HomeFaq from "@/components/home/HomeFaq";
import Pandits from "@/components/home/Pandits";
import PujaPaath from "@/components/home/PujaPaath";
import Sanskaars from "@/components/home/Sanskaars";
import Testimonials from "@/components/home/Testimonials";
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
            <Navbar />
            <Hero />
            <ExploreStrip />
            <PujaPaath onBook={bookPooja} />
            <Sanskaars />
            <Pandits />
            <Testimonials />
            <HomeFaq />
            <BookingForm pooja={pooja} onPoojaChange={setPooja} />
        </HomeContentProvider>
    );
}
