"use client";
import { useId, useState, type FormEvent } from "react";
import Link from "@/components/LocalLink";
import { useLang } from "@/lib/lang";
import { payFor } from "@/lib/pay-client";
import type { Course } from "./data";

type Status = "idle" | "saving" | "paid" | "unavailable" | "failed" | "login" | "error";

const MODE_LABEL: Record<Course["mode"], string> = { online: "ऑनलाइन", offline: "ऑफलाइन", both: "ऑनलाइन / ऑफलाइन" };

/** One course with an inline booking form. Creates a course booking, then pays for it through payFor. */
export default function CourseCard({ course }: { course: Course }) {
    const { lang, tr } = useLang();
    const uid = useId();
    const [open, setOpen] = useState(false);
    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [address, setAddress] = useState("");
    const [status, setStatus] = useState<Status>("idle");
    const needsAddress = course.mode !== "online";
    const price = course.pricePaise > 0 ? `₹${new Intl.NumberFormat("en-IN").format(course.pricePaise / 100)}` : tr("निःशुल्क");
    const details = [course.duration, course.schedule, course.teacher, course.city].filter(Boolean);

    const submit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setStatus("saving");
        try {
            const response = await fetch("/api/bookings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    bookingKind: "course",
                    courseId: course.id,
                    fullName: name.trim(),
                    phone: phone.trim(),
                    poojaType: course.name,
                    address: needsAddress ? address.trim() : "Online class",
                    lang
                })
            });
            if (response.status === 401) {
                setStatus("login");
                return;
            }
            const data = (await response.json().catch(() => null)) as { id?: string | null } | null;
            if (!response.ok || !data?.id) {
                setStatus("error");
                return;
            }
            const result = await payFor("booking", data.id);
            setStatus(result === "paid" ? "paid" : result === "unavailable" ? "unavailable" : "failed");
        } catch (error) {
            console.error("course booking failed", error);
            setStatus("error");
        }
    };

    return (
        <article className="mp-card">
            <div className="mp-card-head">
                <div className="mp-card-icon" aria-hidden="true">
                    <i className="fas fa-chalkboard-teacher" />
                </div>
                <span className="mp-badge mp-badge-gold">{tr(MODE_LABEL[course.mode])}</span>
            </div>
            <h2 className="mp-card-title">{course.name}</h2>
            {course.subject && <p className="mp-card-desc">{course.subject}</p>}
            {course.descr && <p className="mp-card-desc">{course.descr}</p>}
            {details.length > 0 && <p className="mp-card-desc">{details.join(" · ")}</p>}
            <div className="mp-card-footer">
                <strong>{price}</strong>
                {!open && (
                    <button type="button" className="mp-btn mp-btn-sm" onClick={() => setOpen(true)}>
                        {tr("कक्षा बुक करें")}
                    </button>
                )}
            </div>

            {open && status !== "paid" && (
                <form className="course-form" onSubmit={submit} aria-busy={status === "saving"}>
                    <div className="mp-field">
                        <label htmlFor={`${uid}-name`} className="mp-label">{tr("पूरा नाम")}</label>
                        <input id={`${uid}-name`} className="mp-input" autoComplete="name" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
                    </div>
                    <div className="mp-field">
                        <label htmlFor={`${uid}-phone`} className="mp-label">{tr("मोबाइल नंबर")}</label>
                        <input id={`${uid}-phone`} className="mp-input" type="tel" inputMode="tel" autoComplete="tel" required pattern="[+]?[0-9 ]{10,15}" maxLength={16} value={phone} onChange={(e) => setPhone(e.target.value)} />
                    </div>
                    {needsAddress && (
                        <div className="mp-field">
                            <label htmlFor={`${uid}-address`} className="mp-label">{tr("पता")}</label>
                            <input id={`${uid}-address`} className="mp-input" autoComplete="street-address" required maxLength={500} value={address} onChange={(e) => setAddress(e.target.value)} />
                        </div>
                    )}
                    <button type="submit" className="mp-btn" disabled={status === "saving"}>
                        {status === "saving" ? tr("कृपया प्रतीक्षा करें...") : tr("भुगतान करें व बुक करें")}
                    </button>
                </form>
            )}

            {status === "paid" && <p className="mp-card-desc" role="status">{tr("भुगतान सफल। आपका प्रवेश दर्ज हो गया है।")}</p>}
            {status === "unavailable" && <p className="mp-card-desc" role="alert">{tr("यह कक्षा अभी उपलब्ध नहीं है।")}</p>}
            {status === "failed" && <p className="mp-card-desc" role="alert">{tr("भुगतान पूरा नहीं हुआ। कृपया पुनः प्रयास करें या सहायता से संपर्क करें।")}</p>}
            {status === "error" && <p className="mp-card-desc" role="alert">{tr("बुकिंग सहेजी नहीं जा सकी। कृपया फिर प्रयास करें।")}</p>}
            {status === "login" && (
                <p className="mp-card-desc" role="alert">
                    {tr("कक्षा बुक करने के लिए पहले लॉगिन करें।")} <Link href="/login?next=%2Fcourses">{tr("लॉगिन")}</Link>
                </p>
            )}
        </article>
    );
}
