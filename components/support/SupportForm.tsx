"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useLang } from "@/lib/lang";
import { useSiteConfig } from "@/lib/site-config";

export type SupportTopic = "contact" | "support" | "complaint";

type SupportFormProps = {
    topic: SupportTopic;
    allowComplaintToggle?: boolean;
    heading?: string;
    subtitle?: string;
};

export default function SupportForm({
    topic,
    allowComplaintToggle = false,
    heading,
    subtitle
}: SupportFormProps) {
    const { lang } = useLang();
    const { whatsapp } = useSiteConfig();
    const isHi = lang === "hi";

    const [activeTopic, setActiveTopic] = useState<SupportTopic>(topic);
    const [fullName, setFullName] = useState("");
    const [phone, setPhone] = useState("");
    const [email, setEmail] = useState("");
    const [message, setMessage] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [submittedId, setSubmittedId] = useState<string | null>(null);

    useEffect(() => {
        setActiveTopic(topic);
    }, [topic]);

    useEffect(() => {
        const controller = new AbortController();
        fetch("/api/auth/me", { signal: controller.signal })
            .then((res) => (res.ok ? res.json() : null))
            .then((data: { user?: { name?: string; phone?: string; email?: string } | null } | null) => {
                if (!data?.user) return;
                if (data.user.name) setFullName((prev) => prev || data.user!.name!);
                if (data.user.phone) setPhone((prev) => prev || data.user!.phone!);
                if (data.user.email) setEmail((prev) => prev || data.user!.email!);
            })
            .catch(() => {
                // Non-blocking prefill; logged-out users can submit freely.
            });
        return () => controller.abort();
    }, []);

    const topicLabels: Record<SupportTopic, string> = isHi
        ? {
              contact: "सामान्य संपर्क",
              support: "सहायता अनुरोध",
              complaint: "शिकायत दर्ज करें"
          }
        : {
              contact: "General Enquiry",
              support: "Help & Support",
              complaint: "Register a Complaint"
          };

    const cleanWhatsapp = (whatsapp || "919413678955").replace(/\D/g, "");
    const whatsappText = encodeURIComponent(
        isHi
            ? `नमस्ते, मुझे ${topicLabels[activeTopic]} के संबंध में सहायता चाहिए।${submittedId ? ` संदर्भ ID: ${submittedId}` : ""}${fullName ? ` नाम: ${fullName}` : ""}${message ? `\n${message}` : ""}`
            : `Hello, I need help regarding ${topicLabels[activeTopic]}.${submittedId ? ` Ref ID: ${submittedId}` : ""}${fullName ? ` Name: ${fullName}` : ""}${message ? `\n${message}` : ""}`
    );
    const whatsappHref = `https://wa.me/${cleanWhatsapp}?text=${whatsappText}`;

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError(null);

        const trimmedName = fullName.trim();
        const normalizedPhone = phone.trim().replace(/[-()]/g, "").replace(/\s+/g, " ");
        const trimmedEmail = email.trim();
        const trimmedMessage = message.trim();

        if (!trimmedName) {
            setError(isHi ? "कृपया अपना पूरा नाम लिखें।" : "Please enter your full name.");
            return;
        }
        if (!trimmedMessage || trimmedMessage.length < 5) {
            setError(isHi ? "कृपया अपना संदेश विस्तार से लिखें।" : "Please enter a brief message describing your request.");
            return;
        }
        if (normalizedPhone && !/^\+?[0-9 ]{10,15}$/.test(normalizedPhone)) {
            setError(isHi ? "कृपया सही मोबाइल नंबर दर्ज करें (10 अंक)।" : "Please enter a valid mobile number (10–15 digits).");
            return;
        }

        setSubmitting(true);
        try {
            const response = await fetch("/api/enquiries", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    fullName: trimmedName,
                    phone: normalizedPhone || undefined,
                    email: trimmedEmail || undefined,
                    topic: activeTopic,
                    message: trimmedMessage,
                    lang
                })
            });
            const data = (await response.json().catch(() => null)) as { ok?: boolean; id?: string | null; error?: string } | null;

            if (!response.ok || !data?.ok) {
                throw new Error(
                    data?.error ||
                        (isHi
                            ? "संदेश भेजने में समस्या आई। कृपया दोबारा प्रयास करें या WhatsApp पर संपर्क करें।"
                            : "Could not send your message. Please try again or reach us on WhatsApp.")
                );
            }

            setSubmittedId(data.id ?? "RECEIVED");
            setMessage("");
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : isHi
                      ? "संदेश भेजने में समस्या आई।"
                      : "Something went wrong while sending your message."
            );
        } finally {
            setSubmitting(false);
        }
    }

    if (submittedId) {
        return (
            <div className="mp-card mp-card-lg" role="status" aria-live="polite">
                <div className="mp-badge mp-badge-success" style={{ marginBottom: 12 }}>
                    <i className="fas fa-check-circle" aria-hidden="true"></i>{" "}
                    {isHi ? "संदेश प्राप्त हुआ" : "Request Received"}
                </div>
                <h3 className="mp-card-title" style={{ marginBottom: 8 }}>
                    {isHi ? "धन्यवाद! हमारी टीम शीघ्र संपर्क करेगी।" : "Thank you! Our team will respond shortly."}
                </h3>
                <p className="mp-card-desc" style={{ marginBottom: 12 }}>
                    {isHi
                        ? `आपका ${topicLabels[activeTopic]} सफलतापूर्वक दर्ज हो गया है।`
                        : `Your ${topicLabels[activeTopic].toLowerCase()} has been submitted successfully.`}
                </p>
                {submittedId !== "RECEIVED" && (
                    <p style={{ fontSize: "0.92rem", opacity: 0.9, marginBottom: 16 }}>
                        <strong>{isHi ? "संदर्भ ID:" : "Reference ID:"}</strong>{" "}
                        <code>{submittedId}</code>
                    </p>
                )}
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                    <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mp-btn mp-btn-whatsapp"
                    >
                        <i className="fab fa-whatsapp" aria-hidden="true"></i>{" "}
                        {isHi ? "WhatsApp पर तुरंत बात करें" : "Continue on WhatsApp"}
                    </a>
                    <button
                        type="button"
                        className="mp-btn-ghost"
                        onClick={() => setSubmittedId(null)}
                    >
                        {isHi ? "नया संदेश भेजें" : "Send Another Message"}
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="mp-card">
            {heading && <h2 style={{ marginBottom: 6 }}>{heading}</h2>}
            {subtitle && <p style={{ opacity: 0.82, marginBottom: 16 }}>{subtitle}</p>}

            {allowComplaintToggle && (
                <div
                    role="group"
                    aria-label={isHi ? "अनुरोध का प्रकार" : "Request type"}
                    style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}
                >
                    <button
                        type="button"
                        className={activeTopic === "support" ? "mp-btn" : "mp-btn-ghost"}
                        aria-pressed={activeTopic === "support"}
                        onClick={() => setActiveTopic("support")}
                    >
                        <i className="fas fa-life-ring" aria-hidden="true"></i>{" "}
                        {isHi ? "सहायता (Support)" : "Help & Support"}
                    </button>
                    <button
                        type="button"
                        className={activeTopic === "complaint" ? "mp-btn" : "mp-btn-ghost"}
                        aria-pressed={activeTopic === "complaint"}
                        onClick={() => setActiveTopic("complaint")}
                    >
                        <i className="fas fa-exclamation-triangle" aria-hidden="true"></i>{" "}
                        {isHi ? "शिकायत (Complaint)" : "Complaint"}
                    </button>
                </div>
            )}

            <form className="mp-form" onSubmit={handleSubmit} noValidate>
                <div className="mp-field">
                    <label htmlFor="support-fullName">
                        {isHi ? "पूरा नाम *" : "Full Name *"}
                    </label>
                    <input
                        id="support-fullName"
                        type="text"
                        required
                        maxLength={100}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={isHi ? "उदा. राजेश शर्मा" : "e.g. Rajesh Sharma"}
                    />
                </div>

                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                        gap: 12
                    }}
                >
                    <div className="mp-field">
                        <label htmlFor="support-phone">
                            {isHi ? "मोबाइल नंबर" : "Mobile Number"}
                        </label>
                        <input
                            id="support-phone"
                            type="tel"
                            maxLength={16}
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="+91 98765 43210"
                        />
                    </div>
                    <div className="mp-field">
                        <label htmlFor="support-email">
                            {isHi ? "ईमेल (वैकल्पिक)" : "Email (Optional)"}
                        </label>
                        <input
                            id="support-email"
                            type="email"
                            maxLength={200}
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                        />
                    </div>
                </div>

                <div className="mp-field">
                    <label htmlFor="support-message">
                        {activeTopic === "complaint"
                            ? isHi
                                ? "शिकायत का विवरण (बुकिंग ID सहित) *"
                                : "Complaint Details (include Booking ID if any) *"
                            : isHi
                              ? "संदेश *"
                              : "Message *"}
                    </label>
                    <textarea
                        id="support-message"
                        required
                        rows={5}
                        maxLength={2000}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder={
                            activeTopic === "complaint"
                                ? isHi
                                    ? "कृपया अपनी समस्या, बुकिंग संदर्भ ID और दिनांक लिखें..."
                                    : "Please describe the issue, booking reference ID, and date..."
                                : isHi
                                  ? "हम आपकी क्या सहायता कर सकते हैं?"
                                  : "How can we help you today?"
                        }
                    />
                </div>

                {error && (
                    <div className="mp-alert mp-alert-error" role="alert">
                        <i className="fas fa-exclamation-circle" aria-hidden="true"></i>
                        <span>{error}</span>
                    </div>
                )}

                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                    <button type="submit" className="mp-btn" disabled={submitting}>
                        <i className="fas fa-paper-plane" aria-hidden="true"></i>{" "}
                        {submitting
                            ? isHi
                                ? "भेजा जा रहा है..."
                                : "Sending..."
                            : activeTopic === "complaint"
                              ? isHi
                                  ? "शिकायत दर्ज करें"
                                  : "Submit Complaint"
                              : isHi
                                ? "संदेश भेजें"
                                : "Send Message"}
                    </button>
                    <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mp-btn mp-btn-whatsapp"
                    >
                        <i className="fab fa-whatsapp" aria-hidden="true"></i>{" "}
                        {isHi ? "WhatsApp सहायता" : "WhatsApp Support"}
                    </a>
                </div>
            </form>
        </div>
    );
}
