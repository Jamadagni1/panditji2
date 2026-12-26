"use client";
import SubNavbar from "@/components/SubNavbar";
import Link from "@/components/LocalLink";
import { useLang } from "@/lib/lang";
import CourseCard from "./CourseCard";
import type { Course } from "./data";

export default function CoursesView({ courses }: { courses: Course[] }) {
    const { tr } = useLang();

    return (
        <main className="mp-page courses-page">
            <SubNavbar>
                <li><Link className="nav-link" href="/categories">{tr("सभी श्रेणियाँ")}</Link></li>
                <li><Link className="nav-link" href="/services">{tr("सेवाएं")}</Link></li>
                <li><Link className="nav-link" href="/cart">{tr("कार्ट")}</Link></li>
                <li><Link className="nav-link" href="/">{tr("होम")}</Link></li>
            </SubNavbar>

            <div className="mp-container">
                <nav className="mp-breadcrumbs" aria-label="Breadcrumb">
                    <Link href="/">{tr("होम")}</Link>
                    <span aria-hidden="true">/</span>
                    <span className="mp-crumb-current">{tr("धार्मिक शिक्षा")}</span>
                </nav>

                <header className="mp-hero">
                    <span className="mp-eyebrow">
                        <i className="fas fa-chalkboard-teacher" aria-hidden="true" />
                        {tr("धार्मिक शिक्षा")}
                    </span>
                    <h1 className="mp-title">{tr("धार्मिक शिक्षा व ऑनलाइन कक्षाएं")}</h1>
                    <p className="mp-subtitle">
                        {tr("वैदिक मंत्र, पूजा विधि, संस्कृत और ज्योतिष की कक्षाएं, ऑनलाइन या ऑफलाइन।")}
                    </p>
                </header>

                {courses.length === 0 ? (
                    <div className="mp-empty">
                        <p className="mp-card-desc">{tr("शीघ्र ही नई कक्षाएं जोड़ी जाएंगी।")}</p>
                    </div>
                ) : (
                    <section className="mp-grid">
                        {courses.map((course) => (
                            <CourseCard key={course.id} course={course} />
                        ))}
                    </section>
                )}
            </div>
        </main>
    );
}
