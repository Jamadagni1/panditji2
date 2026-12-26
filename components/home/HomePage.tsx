"use client";
import { useCallback, useState } from "react";
import BookingForm from "@/components/BookingForm";
import Navbar from "@/components/Navbar";
import ExploreStrip from "@/components/home/ExploreStrip";
import Hero from "@/components/home/Hero";
import HomeFaq from "@/components/home/HomeFaq";
import HomeSearch from "@/components/home/HomeSearch";
import { Announcements, FeaturedProviders, FestivalOffers, PopularServices, PopularTemples } from "@/components/home/LiveSections";
import type { HomeLive } from "@/components/home/live-data";
import Pandits from "@/components/home/Pandits";
import PujaPaath from "@/components/home/PujaPaath";
import Sanskaars from "@/components/home/Sanskaars";
import Testimonials from "@/components/home/Testimonials";
import { scrollToSection } from "@/lib/utils";
import { HomeContentProvider } from "@/lib/site-config";
import type { HomeContent } from "@/lib/site-config-defaults";

export default function HomePage({ content, live }: { content: HomeContent; live: HomeLive }) {
    const [pooja, setPooja] = useState("");

    /** Port of script.js bookSpecificPooja(): scroll to booking and preselect the pooja. */
    const bookPooja = useCallback((title: string) => {
        scrollToSection("booking");
        setPooja(title);
    }, []);

    return (
        <HomeContentProvider content={content}>
            <Navbar />
            <Announcements items={live.banners.filter((b) => b.kind === "announcement")} />
            <Hero />
            <HomeSearch categories={live.categories} cities={live.cities} />
            <FestivalOffers items={live.banners.filter((b) => b.kind !== "announcement")} />
            <ExploreStrip />
            <PujaPaath onBook={bookPooja} />
            <PopularServices items={live.services} />
            <Sanskaars />
            <Pandits />
            <PopularTemples items={live.temples} />
            <FeaturedProviders items={live.vendors} />
            <Testimonials reviews={live.reviews} />
            <HomeFaq />
            <BookingForm pooja={pooja} onPoojaChange={setPooja} />
        </HomeContentProvider>
    );
}
