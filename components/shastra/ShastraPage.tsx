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
            <section className="section" style={{ paddingTop: "145px", paddingBottom: "45px" }}>
                <div className="container">
                    <div className="section-header">
                        <h1 className="section-title">
                            {tr("संस्कृत एवं शास्त्र")} <span style={{ color: "var(--accent)" }}>{tr("प्रशिक्षण पीठ")}</span>
                        </h1>
                        <p className="section-subtitle">
                            {tr("देवभाषा संस्कृत, पाणिनीय व्याकरण, वैदिक कर्मकांड, ज्योतिष और भारतीय दर्शन का प्रामाणिक शिक्षण — ऑनलाइन लाइव कक्षाओं एवं आवासीय गुरुकुल मार्गदर्शन के साथ।")}
                        </p>

                        <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", justifyContent: "center", marginTop: "1.6rem" }}>
                            <a href="#demoAdmissionSection" className="book-btn shimmer" style={{ textDecoration: "none", padding: "0.95rem 2rem" }}>
                                <i className="fas fa-graduation-cap"></i> {tr("निःशुल्क डेमो कक्षा बुक करें")}
                            </a>
                            <a href="#coursesSection" className="syllabus-outline-btn" style={{ textDecoration: "none", padding: "0.95rem 1.8rem" }}>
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
            <section id="coursesSection" className="section" style={{ paddingTop: "10px" }}>
                <div className="container">
                    <h2 style={{ color: "white", marginBottom: "1.2rem", fontSize: "2rem", borderLeft: "4px solid var(--gold)", paddingLeft: "15px" }}>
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
                                style={{ textAlign: "left", padding: "2rem", display: "flex", flexDirection: "column" }}
                            >
                                <div className="course-meta-tags">
                                    <span className="course-tag"><i className="far fa-clock"></i> {tr(course.duration)}</span>
                                    <span className="course-tag">{tr(course.level)}</span>
                                    <span className="course-tag">{tr(course.mode)}</span>
                                </div>
                                <div className="service-icon" style={{ margin: "0 0 1.2rem 0" }}>
                                    <i className={`fas ${course.icon}`}></i>
                                </div>
                                <h3 style={{ color: "var(--gold)", fontSize: "1.42rem", marginBottom: "10px" }}>{tr(course.title)}</h3>
                                <p style={{ color: "#cbd5e1", lineHeight: 1.65, marginBottom: "20px" }}>{tr(course.desc)}</p>
                                <div className="course-btn-row">
                                    <button
                                        type="button"
                                        className="book-btn"
                                        style={{ padding: "0.75rem 1.3rem", fontSize: "0.92rem" }}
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
            <section className="section" style={{ background: "rgba(255,255,255,0.02)", paddingTop: "40px", paddingBottom: "40px" }}>
                <div className="container">
                    <h2 style={{ color: "white", marginBottom: "0.8rem", fontSize: "1.9rem", borderLeft: "4px solid var(--gold)", paddingLeft: "15px" }}>
                        {tr("कक्षा की एक झलक: सूत्र एवं मंत्र स्वाध्याय")}
                    </h2>
                    <p style={{ color: "#cbd5e1", marginBottom: "1rem" }}>
                        {tr("देखें कि हमारी कक्षाओं में व्याकरण सूत्रों और वैदिक मंत्रों को किस प्रकार सरल और वैज्ञानिक ढंग से पढ़ाया जाता है:")}
                    </p>

                    <div className="sutra-showcase">
                        <div className="sutra-tabs">
                            {SUTRA_TABS.map((tab) => (
                                <button
                                    key={tab.key}
                                    type="button"
                                    className={sutraKey === tab.key ? "sutra-tab-btn active" : "sutra-tab-btn"}
                                    aria-pressed={sutraKey === tab.key}
                                    onClick={() => setSutraKey(tab.key)}
                                >
                                    {tr(tab.label)}
                                </button>
                            ))}
                        </div>
                        <div className="sutra-display-box">{SUTRA_SAMPLES[sutraKey]}</div>
                    </div>
                </div>
            </section>

            {/* OFFLINE CAMPUS + FREE DEMO ADMISSION FORM */}
            <section id="demoAdmissionSection" className="section" style={{ paddingTop: "50px" }}>
                <div className="container">
                    <div
                        className="booking-card"
                        style={{
                            textAlign: "center",
                            borderColor: "var(--gold)",
                            background: "linear-gradient(135deg, rgba(253, 203, 110, 0.06), rgba(164, 22, 26, 0.06))"
                        }}
                    >
                        <i className="fas fa-university" style={{ fontSize: "3rem", color: "var(--gold)", marginBottom: "0.8rem" }}></i>
                        <h2 style={{ fontSize: "2rem", color: "white", marginBottom: "0.8rem" }}>{tr("निःशुल्क डेमो कक्षा एवं परिसर प्रवेश")}</h2>
                        <p style={{ color: "#cbd5e1", fontSize: "1.08rem", lineHeight: 1.75, maxWidth: "780px", margin: "0 auto" }}>
                            {tr("ऑनलाइन लाइव बैच या आवासीय गुरुकुल परिसर (Offline Campus) में प्रवेश लेने से पहले अपनी रुचि का विषय चुनें और हमारे आचार्यों से सीधा मार्गदर्शन प्राप्त करें।")}
                        </p>

                        <form noValidate onSubmit={submitAdmissionWhatsApp}>
                        <div className="demo-form-grid">
                            <div>
                                <label htmlFor="studentName" style={{ color: "#FDCB6E", fontWeight: 600 }}>{tr("छात्र / जिज्ञासु का नाम")}</label>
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
                                <label htmlFor="studentCity" style={{ color: "#FDCB6E", fontWeight: 600 }}>{tr("आपका शहर / राज्य")}</label>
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
                                <label htmlFor="studentCourse" style={{ color: "#FDCB6E", fontWeight: 600 }}>{tr("इच्छित पाठ्यक्रम")}</label>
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
                                <label htmlFor="studentMode" style={{ color: "#FDCB6E", fontWeight: 600 }}>{tr("शिक्षण माध्यम")}</label>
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

                        <div style={{ marginTop: "1.8rem" }}>
                            <button
                                type="submit"
                                className="book-btn shimmer"
                                style={{ width: "auto", padding: "1.1rem 2.6rem" }}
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
                            <h2 id="syllabusModalTitle" style={{ color: "var(--gold)", fontSize: "1.65rem", marginBottom: "10px" }}>{tr(modalCourse.title)}</h2>
                            <p style={{ color: "#e2e8f0", lineHeight: 1.75, marginBottom: "1.2rem" }}>{tr(modalCourse.desc)}</p>
                            <h4 style={{ color: "var(--gold)", marginBottom: "8px" }}>
                                <i className="fas fa-book-reader"></i> {tr("मुख्य पाठ्यक्रम रूपरेखा:")}
                            </h4>
                            <ul style={{ color: "#cbd5e1", lineHeight: 1.9, paddingLeft: "20px", marginBottom: "1.5rem" }}>
                                {modalCourse.modules.map((m) => (
                                    <li key={m}>{tr(m)}</li>
                                ))}
                            </ul>
                            <button
                                type="button"
                                className="book-btn shimmer"
                                style={{ width: "100%", padding: "0.95rem" }}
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
