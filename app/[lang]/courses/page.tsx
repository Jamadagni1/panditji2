import type { Metadata } from "next";
import { pageMetadata } from "@/lib/i18n/metadata";
import "../marketplace.css";
import "./courses.css";
import CoursesView from "./CoursesView";
import { loadCourses } from "./data";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
    return pageMetadata(
        (await params).lang,
        "/courses",
        "Religious Courses & Online Classes | Panditji Seva",
        "Online and in-person classes in Sanatan Dharma: Vedic chanting, puja vidhi, Sanskrit and Jyotish."
    );
}

export default async function CoursesPage() {
    return <CoursesView courses={await loadCourses()} />;
}
