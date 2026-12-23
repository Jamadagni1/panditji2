"use client";
import { FormEvent, useState } from "react";
import "./support.css";

type Props = {
    bookingId: string;
    defaultName: string;
    defaultCity?: string | null;
    lang: string;
};

export default function BookingReviewBox({ bookingId, defaultName, defaultCity, lang }: Props) {
    const isHi = lang === "hi";
    const [open, setOpen] = useState(false);
    const [rating, setRating] = useState(5);
    const [body, setBody] = useState("");
    const [city, setCity] = useState(defaultCity ?? "");
    const [submitting, setSubmitting] = useState(false);
    const [done, setDone] = useState(false);
    const [error, setError] = useState("");

    if (done) {
        return (
            <p className="muted brb-status" role="status">
                {isHi
                    ? "धन्यवाद! आपकी समीक्षा स्वीकृति के लिए दर्ज कर ली गई है।"
                    : "Thank you! Your review has been submitted for approval."}
            </p>
        );
    }

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (submitting) return;
        const message = body.trim();
        if (!message) {
            setError(isHi ? "कृपया अपना अनुभव लिखें।" : "Please share a brief review.");
            return;
        }
        setSubmitting(true);
        setError("");
        try {
            const res = await fetch("/api/reviews", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    bookingId,
                    name: defaultName,
                    city: city.trim() || undefined,
                    rating,
                    body: message,
                    lang
                })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || !data?.ok) {
                setError(typeof data?.error === "string" ? data.error : isHi ? "समीक्षा सबमिट नहीं हो सकी।" : "Could not submit review.");
                return;
            }
            setDone(true);
        } catch {
            setError(isHi ? "नेटवर्क त्रुटि। कृपया पुनः प्रयास करें।" : "Network error. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    if (!open) {
        return (
            <button
                type="button"
                className="link-btn brb-open"
                onClick={() => setOpen(true)}
            >
                {isHi ? "समीक्षा लिखें" : "Write a Review"}
            </button>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="brb-form">
            <div className="brb-rating">
                <span className="muted">{isHi ? "रेटिंग:" : "Rating:"}</span>
                {[1, 2, 3, 4, 5].map((star) => (
                    <button
                        key={star}
                        type="button"
                        aria-label={`${star} star${star > 1 ? "s" : ""}`}
                        aria-pressed={rating >= star}
                        onClick={() => setRating(star)}
                        className={`brb-star${rating >= star ? " is-on" : ""}`}
                    >
                        ★
                    </button>
                ))}
            </div>
            <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                maxLength={100}
                placeholder={isHi ? "आपका शहर (वैकल्पिक)" : "Your city (optional)"}
                className="brb-input"
            />
            <textarea
                rows={2}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                maxLength={1000}
                required
                placeholder={isHi ? "पूजा सेवा का आपका अनुभव..." : "Share your experience with the ritual service..."}
                className="brb-input"
            />
            {error && <p className="muted brb-error" role="alert">{error}</p>}
            <div className="brb-actions">
                <button type="submit" className="link-btn" disabled={submitting}>
                    {submitting ? (isHi ? "भेज रहे हैं..." : "Submitting...") : isHi ? "समीक्षा भेजें" : "Submit Review"}
                </button>
                <button type="button" className="link-btn" onClick={() => setOpen(false)}>
                    {isHi ? "रद्द करें" : "Cancel"}
                </button>
            </div>
        </form>
    );
}
