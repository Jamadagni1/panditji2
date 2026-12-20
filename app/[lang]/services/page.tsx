import { Suspense } from "react";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/i18n/metadata";
import ServicesListing from "@/components/marketplace/ServicesListing";
import "../marketplace.css";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata(
        (await params).lang,
        "/services",
        "All Services | Panditji Seva — Filter by City, Price, Language & Type",
        "Browse verified Pandits, Online Pujas, Astrology, Kundli Matching, Religious Events, Pilgrimage, Courses, and Yoga services with transparent pricing."
    );
}

export default function ServicesPage() {
    return (
        <Suspense
            fallback={
                <main className="mp-page">
                    <div className="mp-container">
                        <div className="mp-empty">
                            <i className="fas fa-spinner fa-spin" aria-hidden="true" />
                            <p className="mp-card-desc">Loading services...</p>
                        </div>
                    </div>
                </main>
            }
        >
            <ServicesListing />
        </Suspense>
    );
}
