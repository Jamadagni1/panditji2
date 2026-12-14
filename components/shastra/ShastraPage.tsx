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
    useDialog(detail?.open ?? false, modalRef, closeDetail);

    const submitAdmissionWhatsApp = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const name = studentName.trim();
        if (!name) {
            setNameError("कृपया अपना नाम लिखें");
            nameRef.current?.focus();
            return;
        }
        setNameError("");
        const city = studentCity.trim() || "उल्लिखित नहीं";
        openWhatsApp(
            `नमस्ते! मुझे संस्कृत एवं शास्त्र प्रशिक्षण के लिए आवेदन करना है:\n• नाम: ${name}\n• शहर: ${city}\n• पाठ्यक्रम: ${studentCourse}\n• माध्यम: ${studentMode}`
        );
    };

    return (
        <div className="shastra-page">
            <Reveal />

            {/* HERO SECTION */}
            <section className="section" style={{ paddingTop: "145px", paddingBottom: "45px" }}>
                <div className="container">
                    <div className="section-header">
                        <h1 className="section-title">
                            संस्कृत एवं शास्त्र <span style={{ color: "var(--accent)" }}>प्रशिक्षण पीठ</span>
                        </h1>
                        <p className="section-subtitle">
                            देवभाषा संस्कृत, पाणिनीय व्याकरण, वैदिक कर्मकांड, ज्योतिष और भारतीय दर्शन का प्रामाणिक शिक्षण — ऑनलाइन लाइव कक्षाओं एवं आवासीय गुरुकुल मार्गदर्शन के साथ।
                        </p>

                        <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", justifyContent: "center", marginTop: "1.6rem" }}>
                            <a href="#demoAdmissionSection" className="book-btn shimmer" style={{ textDecoration: "none", padding: "0.95rem 2rem" }}>
                                <i className="fas fa-graduation-cap"></i> निःशुल्क डेमो कक्षा बुक करें
                            </a>
                            <a href="#coursesSection" className="syllabus-outline-btn" style={{ textDecoration: "none", padding: "0.95rem 1.8rem" }}>
                                <i className="fas fa-layer-group"></i> सभी पाठ्यक्रम देखें
                            </a>
                        </div>
                    </div>

                    <div className="academy-highlights">
                        <div className="highlight-pill-card">
                            <h3>100% लाइव</h3>
                            <p>आचार्यों के साथ सीधा संवाद व शंका समाधान</p>
                        </div>
                        <div className="highlight-pill-card">
                            <h3>शून्य से शिखर</h3>
                            <p>बिना पूर्व ज्ञान के भी सरल क्रमबद्ध शिक्षण</p>
                        </div>
                        <div className="highlight-pill-card">
                            <h3>शास्त्र-प्रमाणित</h3>
                            <p>पाणिनीय व गुरुकुल परंपरा पर आधारित पाठ्यक्रम</p>
                        </div>
                        <div className="highlight-pill-card">
                            <h3>प्रमाण-पत्र</h3>
                            <p>पाठ्यक्रम पूर्ण होने पर संस्थागत प्रमाण-पत्र</p>