"use client";
import { FormEvent, useRef, useState } from "react";
import Reveal from "@/components/Reveal";
import { useDialog } from "@/components/gallery/useDialog";
import { WHATSAPP_NUMBER } from "@/lib/utils";
import { COURSES_DATA, SUTRA_SAMPLES, CourseCat, SutraKey } from "./shastra-data";

type CourseFilter = "all" | CourseCat;

const COURSE_FILTERS: { cat: CourseFilter; label: string }[] = [
    { cat: "all", label: "सभी पाठ्यक्रम" },
    { cat: "language", label: "भाषा एवं व्याकरण" },
    { cat: "ritual", label: "कर्मकांड एवं ज्योतिष" },
    { cat: "philosophy", label: "दर्शन एवं साहित्य" }
];

const SUTRA_TABS: { key: SutraKey; label: string }[] = [
    { key: "maheshwara", label: "माहेश्वर सूत्र (वर्ण-समाम्नाय)" },
    { key: "panini", label: "पाणिनीय सूत्र पद्धति" },
    { key: "mantra", label: "वैदिक सस्वर उच्चारण" }
];

const COURSE_OPTIONS = [
    "संस्कृत संभाषण (Spoken Sanskrit)",
    "पाणिनीय व्याकरण (अष्टाध्यायी)",
    "कर्मकांड एवं पौरोहित्य",
    "फलित एवं सिद्धांत ज्योतिष",
    "वेदांत, गीता एवं उपनिषद",
    "संस्कृत साहित्य एवं काव्य",
    "आवासीय गुरुकुल परिसर (Offline Campus)"
];

const MODE_OPTIONS = ["ऑनलाइन लाइव कक्षा", "ऑफलाइन आवासीय परिसर"];

function openWhatsApp(message: string) {
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
}

function enrollCourseWhatsApp(courseTitle: string) {
    openWhatsApp(`नमस्ते! मुझे *${courseTitle}* पाठ्यक्रम में प्रवेश / निःशुल्क डेमो कक्षा की जानकारी चाहिए।`);
}

export default function ShastraPage() {
    const [courseFilter, setCourseFilter] = useState<CourseFilter>("all");
    const [sutraKey, setSutraKey] = useState<SutraKey>("maheshwara");
    const [detail, setDetail] = useState<{ id: string; open: boolean } | null>(null);
    const [studentName, setStudentName] = useState("");
    const [nameError, setNameError] = useState("");
    const [studentCity, setStudentCity] = useState("");
    const [studentCourse, setStudentCourse] = useState(COURSE_OPTIONS[0]);
    const [studentMode, setStudentMode] = useState(MODE_OPTIONS[0]);
    const nameRef = useRef<HTMLInputElement>(null);
    const modalRef = useRef<HTMLDivElement>(null);

    const courses = COURSES_DATA.filter((c) => courseFilter === "all" || c.cat === courseFilter);
    const modalCourse = COURSES_DATA.find((c) => c.id === detail?.id);

    const closeDetail = () => setDetail((d) => (d ? { ...d, open: false } : d));