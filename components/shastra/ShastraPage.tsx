"use client";
import { FormEvent, useRef, useState } from "react";
import Reveal from "@/components/Reveal";
import { useDialog } from "@/components/gallery/useDialog";
import { WHATSAPP_NUMBER } from "@/lib/utils";
import { useLang } from "@/lib/lang";
import { COURSES_DATA, SUTRA_SAMPLES, Course, CourseCat, SutraKey } from "./shastra-data";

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

// English names for the team summary added to non-English WhatsApp messages.
const COURSE_EN: Record<string, string> = {
    sambhashan: "Spoken Sanskrit",
    panini_vyakaran: "Paninian Grammar",
    karmakanda: "Karmakanda and Priesthood",
    jyotish: "Vedic Astrology and Panchang",
    vedanta_gita: "Vedanta, Gita and Upanishads",
    sahitya_kavya: "Sanskrit Literature and Poetry"
};
const COURSE_OPTIONS_EN = [
    "Spoken Sanskrit",
    "Paninian Grammar (Ashtadhyayi)",
    "Karmakanda and Priesthood",
    "Predictive and Siddhanta Astrology",
    "Vedanta, Gita and Upanishads",
    "Sanskrit Literature and Poetry",
    "Residential Gurukul (Offline Campus)"
];
const MODE_OPTIONS_EN = ["Online live class", "Offline residential campus"];

function openWhatsApp(message: string) {
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
}

export default function ShastraPage() {
    const { lang, tr } = useLang();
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

    const enrollCourseWhatsApp = (course: Course) => {
        let message = tr("नमस्ते! मुझे *{course}* पाठ्यक्रम में प्रवेश / निःशुल्क डेमो कक्षा की जानकारी चाहिए।", { course: tr(course.title) });
        if (lang !== "en") message += `\n\n[English] Admission / free demo enquiry: ${COURSE_EN[course.id] ?? course.id}`;
        openWhatsApp(message);
    };

    const submitAdmissionWhatsApp = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const name = studentName.trim();
        if (!name) {
            setNameError("कृपया अपना नाम लिखें");
            nameRef.current?.focus();
            return;
        }
        setNameError("");
        const city = studentCity.trim();
        let message = [
            tr("नमस्ते! मुझे संस्कृत एवं शास्त्र प्रशिक्षण के लिए आवेदन करना है:"),
            `• ${tr("नाम")}: ${name}`,
            `• ${tr("शहर")}: ${city || tr("उल्लिखित नहीं")}`,
            `• ${tr("पाठ्यक्रम")}: ${tr(studentCourse)}`,
            `• ${tr("माध्यम")}: ${tr(studentMode)}`
        ].join("\n");
        if (lang !== "en") {
            const course = COURSE_OPTIONS_EN[COURSE_OPTIONS.indexOf(studentCourse)];
            const mode = MODE_OPTIONS_EN[MODE_OPTIONS.indexOf(studentMode)];
            message += `\n\n[English] Course application\nName: ${name}\nCity: ${city || "not given"}\nCourse: ${course}\nMode: ${mode}`;
        }
        openWhatsApp(message);
    };

    return (
        <div className="shastra-page">
            <Reveal />

            {/* HERO SECTION */}
            <section className="section shastra-hero">
                <div className="container">
                    <div className="section-header">
                        <h1 className="section-title">
                            {tr("संस्कृत एवं शास्त्र")} <span style={{ color: "var(--primary)" }}>{tr("प्रशिक्षण पीठ")}</span>
                        </h1>
                        <p className="section-subtitle">
                            {tr("देवभाषा संस्कृत, पाणिनीय व्याकरण, वैदिक कर्मकांड, ज्योतिष और भारतीय दर्शन का प्रामाणिक शिक्षण — ऑनलाइन लाइव कक्षाओं एवं आवासीय गुरुकुल मार्गदर्शन के साथ।")}
                        </p>

                        <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", justifyContent: "center", marginTop: "24px" }}>
                            <a href="#demoAdmissionSection" className="book-btn" style={{ textDecoration: "none", padding: "14px 28px" }}>
                                <i className="fas fa-graduation-cap"></i> {tr("निःशुल्क डेमो कक्षा बुक करें")}
                            </a>
                            <a href="#coursesSection" className="syllabus-outline-btn" style={{ textDecoration: "none", padding: "14px 26px" }}>
                                <i className="fas fa-layer-group"></i> {tr("सभी पाठ्यक्रम देखें")}
                            </a>
                        </div>
                    </div>

                    <div className="academy-highlights">
                        <div className="highlight-pill-card">
                            <h3>{tr("100% लाइव")}</h3>
                            <p>{tr("आचार्यों के साथ सीधा संवाद व शंका समाधान")}</p>
                        </div>
                        <div className="highlight-pill-card">
                            <h3>{tr("शून्य से शिखर")}</h3>
                            <p>{tr("बिना पूर्व ज्ञान के भी सरल क्रमबद्ध शिक्षण")}</p>
                        </div>
                        <div className="highlight-pill-card">
                            <h3>{tr("शास्त्र-प्रमाणित")}</h3>
                            <p>{tr("पाणिनीय व गुरुकुल परंपरा पर आधारित पाठ्यक्रम")}</p>
                        </div>
                        <div className="highlight-pill-card">
                            <h3>{tr("प्रमाण-पत्र")}</h3>
                            <p>{tr("पाठ्यक्रम पूर्ण होने पर संस्थागत प्रमाण-पत्र")}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* COURSES SECTION */}
            <section id="coursesSection" className="section" style={{ paddingTop: "48px", paddingBottom: "56px" }}>
                <div className="container">
                    <h2 style={{ fontFamily: "var(--font-serif)", color: "var(--text)", marginBottom: "20px", fontSize: "clamp(1.5rem, 3vw, 2rem)", borderInlineStart: "4px solid var(--primary)", paddingInlineStart: "14px" }}>
                        {tr("प्रमुख पाठ्यक्रम (Courses)")}
                    </h2>

                    <div className="course-filter-bar">
                        {COURSE_FILTERS.map((f) => (
                            <button
                                key={f.cat}
                                type="button"
                                className={courseFilter === f.cat ? "course-filter-btn active" : "course-filter-btn"}
                                aria-pressed={courseFilter === f.cat}
                                onClick={() => setCourseFilter(f.cat)}
                            >
                                {tr(f.label)}
                            </button>
                        ))}
                    </div>

                    <div className="services-grid">
                        {courses.map((course) => (
                            <div
                                key={course.id}
                                className="service-card"
                                style={{ textAlign: "start", padding: "26px", display: "flex", flexDirection: "column" }}
                            >
                                <div className="course-meta-tags">
                                    <span className="course-tag"><i className="far fa-clock"></i> {tr(course.duration)}</span>
                                    <span className="course-tag">{tr(course.level)}</span>
                                    <span className="course-tag">{tr(course.mode)}</span>
                                </div>
                                <div className="service-icon" style={{ margin: "0 0 18px 0" }}>
                                    <i className={`fas ${course.icon}`}></i>
                                </div>
                                <h3 style={{ fontFamily: "var(--font-serif)", color: "var(--maroon)", fontSize: "1.35rem", marginBottom: "10px" }}>{tr(course.title)}</h3>
                                <p style={{ color: "var(--text-secondary)", lineHeight: 1.65, marginBottom: "20px" }}>{tr(course.desc)}</p>
                                <div className="course-btn-row">
                                    <button
                                        type="button"
                                        className="book-btn"
                                        style={{ padding: "11px 18px", fontSize: "0.92rem", minHeight: "44px" }}
                                        onClick={() => enrollCourseWhatsApp(course)}
                                    >
                                        <i className="fab fa-whatsapp"></i> {tr("प्रवेश लें")}
                                    </button>
                                    <button type="button" className="syllabus-outline-btn" onClick={() => setDetail({ id: course.id, open: true })}>
                                        <i className="fas fa-list-check"></i> {tr("पाठ्यक्रम देखें")}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* INTERACTIVE SUTRA & MANTRA CORNER */}
            <section className="section" style={{ background: "var(--bg)", paddingTop: "56px", paddingBottom: "56px" }}>
                <div className="container">
                    <h2 style={{ fontFamily: "var(--font-serif)", color: "var(--text)", marginBottom: "10px", fontSize: "clamp(1.45rem, 2.8vw, 1.9rem)", borderInlineStart: "4px solid var(--primary)", paddingInlineStart: "14px" }}>
                        {tr("कक्षा की एक झलक: सूत्र एवं मंत्र स्वाध्याय")}
                    </h2>
                    <p style={{ color: "var(--text-secondary)", marginBottom: "16px" }}>
                        {tr("देखें कि हमारी कक्षाओं में व्याकरण सूत्रों और वैदिक मंत्रों को किस प्रकार सरल और वैज्ञानिक ढंग से पढ़ाया जाता है:")}
                    </p>

                    <div className="sutra-showcase">
                        <div className="sutra-tabs" role="tablist">
                            {SUTRA_TABS.map((tab) => (
                                <button
                                    key={tab.key}
                                    id={`sutra-tab-${tab.key}`}
                                    type="button"
                                    role="tab"
                                    className={sutraKey === tab.key ? "sutra-tab-btn active" : "sutra-tab-btn"}
                                    aria-selected={sutraKey === tab.key}
                                    aria-controls={`sutra-panel-${tab.key}`}
                                    onClick={() => setSutraKey(tab.key)}
                                >
                                    {tr(tab.label)}
                                </button>
                            ))}
                        </div>
                        <div
                            id={`sutra-panel-${sutraKey}`}
                            role="tabpanel"
                            aria-labelledby={`sutra-tab-${sutraKey}`}
                            className="sutra-display-box"
                        >
                            {SUTRA_SAMPLES[sutraKey]}
                        </div>
                    </div>
                </div>
            </section>

            {/* OFFLINE CAMPUS + FREE DEMO ADMISSION FORM */}
            <section id="demoAdmissionSection" className="section" style={{ paddingTop: "56px", paddingBottom: "72px" }}>
                <div className="container">
                    <div
                        className="booking-card"
                        style={{
                            textAlign: "center",
                            borderTop: "3px solid var(--primary)"
                        }}
                    >
                        <i className="fas fa-university" style={{ fontSize: "2.6rem", color: "var(--primary)", marginBottom: "12px" }}></i>
                        <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "clamp(1.5rem, 3vw, 2rem)", color: "var(--maroon)", marginBottom: "10px" }}>{tr("निःशुल्क डेमो कक्षा एवं परिसर प्रवेश")}</h2>
                        <p style={{ color: "var(--text-secondary)", fontSize: "1.02rem", lineHeight: 1.7, maxWidth: "740px", margin: "0 auto" }}>
                            {tr("ऑनलाइन लाइव बैच या आवासीय गुरुकुल परिसर (Offline Campus) में प्रवेश लेने से पहले अपनी रुचि का विषय चुनें और हमारे आचार्यों से सीधा मार्गदर्शन प्राप्त करें।")}
                        </p>

                        <form noValidate onSubmit={submitAdmissionWhatsApp}>
                        <div className="demo-form-grid">
                            <div>
                                <label htmlFor="studentName" style={{ color: "var(--maroon)", fontWeight: 600, fontSize: "0.92rem" }}>{tr("छात्र / जिज्ञासु का नाम")}</label>
                                <input
                                    type="text"
                                    id="studentName"
                                    className="demo-input"
                                    placeholder={tr("अपना पूरा नाम लिखें")}
                                    autoComplete="name"
                                    maxLength={80}
                                    aria-required="true"
                                    aria-invalid={nameError ? true : undefined}
                                    aria-describedby={nameError ? "studentNameError" : undefined}
                                    ref={nameRef}
                                    value={studentName}
                                    onChange={(e) => {
                                        setStudentName(e.target.value);
                                        if (nameError) setNameError("");
                                    }}
                                />
                                {nameError && <p id="studentNameError" role="alert" className="form-error">{tr(nameError)}</p>}
                            </div>
                            <div>
                                <label htmlFor="studentCity" style={{ color: "var(--maroon)", fontWeight: 600, fontSize: "0.92rem" }}>{tr("आपका शहर / राज्य")}</label>
                                <input
                                    type="text"
                                    id="studentCity"
                                    className="demo-input"
                                    placeholder={tr("जैसे: हैदराबाद / वाराणसी")}
                                    autoComplete="address-level2"
                                    maxLength={80}
                                    value={studentCity}
                                    onChange={(e) => setStudentCity(e.target.value)}
                                />
                            </div>
                            <div>
                                <label htmlFor="studentCourse" style={{ color: "var(--maroon)", fontWeight: 600, fontSize: "0.92rem" }}>{tr("इच्छित पाठ्यक्रम")}</label>
                                <select
                                    id="studentCourse"
                                    className="demo-input"
                                    value={studentCourse}
                                    onChange={(e) => setStudentCourse(e.target.value)}
                                >
                                    {COURSE_OPTIONS.map((opt) => (
                                        <option key={opt} value={opt}>{tr(opt)}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="studentMode" style={{ color: "var(--maroon)", fontWeight: 600, fontSize: "0.92rem" }}>{tr("शिक्षण माध्यम")}</label>
                                <select
                                    id="studentMode"
                                    className="demo-input"
                                    value={studentMode}
                                    onChange={(e) => setStudentMode(e.target.value)}
                                >
                                    {MODE_OPTIONS.map((opt) => (
                                        <option key={opt} value={opt}>{tr(opt)}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div style={{ marginTop: "24px" }}>
                            <button
                                type="submit"
                                className="book-btn"
                                style={{ width: "auto", padding: "14px 32px" }}
                            >
                                <i className="fab fa-whatsapp"></i> {tr("निःशुल्क डेमो / प्रवेश के लिए भेजें")}
                            </button>
                        </div>
                        </form>
                    </div>
                </div>
            </section>

            {/* SYLLABUS MODAL */}
            <div className={detail?.open ? "syllabus-modal open" : "syllabus-modal"} onClick={closeDetail}>
                <div
                    ref={modalRef}
                    className="syllabus-modal-card"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="syllabusModalTitle"
                    onClick={(e) => e.stopPropagation()}
                >
                    <button type="button" className="syllabus-close" onClick={closeDetail} aria-label={tr("बंद करें")}>
                        &times;
                    </button>
                    {modalCourse && (
                        <>
                            <div className="course-meta-tags">
                                <span className="course-tag">{tr(modalCourse.duration)}</span>
                                <span className="course-tag">{tr(modalCourse.level)}</span>
                                <span className="course-tag">{tr(modalCourse.mode)}</span>
                            </div>
                            <h2 id="syllabusModalTitle" style={{ fontFamily: "var(--font-serif)", color: "var(--maroon)", fontSize: "1.65rem", marginBottom: "10px" }}>{tr(modalCourse.title)}</h2>
                            <p style={{ color: "var(--text)", lineHeight: 1.75, marginBottom: "18px" }}>{tr(modalCourse.desc)}</p>
                            <h4 style={{ fontFamily: "var(--font-serif)", color: "var(--primary)", marginBottom: "8px" }}>
                                <i className="fas fa-book-reader"></i> {tr("मुख्य पाठ्यक्रम रूपरेखा:")}
                            </h4>
                            <ul style={{ color: "var(--text-secondary)", lineHeight: 1.9, paddingInlineStart: "20px", marginBottom: "22px" }}>
                                {modalCourse.modules.map((m) => (
                                    <li key={m}>{tr(m)}</li>
                                ))}
                            </ul>
                            <button
                                type="button"
                                className="book-btn"
                                style={{ width: "100%", padding: "14px" }}
                                onClick={() => enrollCourseWhatsApp(modalCourse)}
                            >
                                <i className="fab fa-whatsapp"></i> {tr("इस पाठ्यक्रम में प्रवेश / डेमो लें")}
                            </button>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
