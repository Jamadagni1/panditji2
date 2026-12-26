"use client";

import { FormEvent, useState } from "react";
import Link from "@/components/LocalLink";
import { useLang } from "@/lib/lang";
import { payFor } from "@/lib/pay-client";

type State = "idle" | "busy" | "login" | "failed" | "saved" | "paid";

export default function ServiceBookingForm({ serviceId, name }: { serviceId: string; name: string }) {
    const { lang } = useLang();
    const isHi = lang === "hi";
    const [state, setState] = useState<State>("idle");
    const [bookingId, setBookingId] = useState("");

    const submit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        setState("busy");
        try {
            const res = await fetch("/api/bookings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ...Object.fromEntries(form), serviceId, poojaType: name, lang })
            });
            if (res.status === 401) return setState("login");
            const data = await res.json().catch(() => null);
            if (!res.ok || !data?.ok) return setState("failed");
            setBookingId(typeof data.id === "string" ? data.id : "");
            setState("saved");
        } catch {
            setState("failed");
        }
    };

    const pay = async () => {
        setState("busy");
        setState((await payFor("booking", bookingId)) === "paid" ? "paid" : "saved");
    };

    if (bookingId) {
        return (
            <div className="mp-form mp-form-tight" role="status">
                <p>{state === "paid" ? (isHi ? "भुगतान सफल रहा।" : "Payment successful.") : isHi ? "बुकिंग अनुरोध दर्ज हो गया।" : "Booking request saved."}</p>
                {state !== "paid" && (
                    <button type="button" className="mp-btn mp-btn-block" disabled={state === "busy"} onClick={pay}>
                        {isHi ? "अभी भुगतान करें" : "Pay Now"}
                    </button>
                )}
                <Link href="/account" className="mp-btn-ghost mp-btn-block">{isHi ? "मेरी बुकिंग देखें" : "View my bookings"}</Link>
            </div>
        );
    }

    return (
        <form className="mp-form mp-form-tight" onSubmit={submit}>
            <label className="mp-field">
                <span className="mp-label">{isHi ? "पूरा नाम" : "Full name"}</span>
                <input className="mp-input" name="fullName" required maxLength={100} autoComplete="name" />
            </label>
            <label className="mp-field">
                <span className="mp-label">{isHi ? "मोबाइल नंबर" : "Mobile number"}</span>
                <input className="mp-input" name="phone" type="tel" required pattern="\+?[0-9 ]{10,15}" autoComplete="tel" />
            </label>
            <label className="mp-field">
                <span className="mp-label">{isHi ? "तारीख" : "Date"}</span>
                <input className="mp-input" name="poojaDate" type="date" />
            </label>
            <label className="mp-field">
                <span className="mp-label">{isHi ? "पता" : "Address"}</span>
                <input className="mp-input" name="address" required maxLength={500} autoComplete="street-address" />
            </label>
            {state === "failed" && <p className="mp-error" role="alert">{isHi ? "बुकिंग सेव नहीं हुई। फिर प्रयास करें।" : "Could not save the booking. Please try again."}</p>}
            {state === "login" && (
                <p className="mp-error" role="alert">
                    <Link href="/login">{isHi ? "बुक करने के लिए लॉगिन करें" : "Please log in to book"}</Link>
                </p>
            )}
            <button type="submit" className="mp-btn mp-btn-block" disabled={state === "busy"}>
                {isHi ? "बुकिंग भेजें" : "Send booking request"}
            </button>
        </form>
    );
}
