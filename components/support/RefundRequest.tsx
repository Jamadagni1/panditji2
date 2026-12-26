"use client";
import { FormEvent, useId, useState } from "react";

type Labels = { open: string; title: string; reason: string; submit: string; busy: string; sent: string; failed: string };

/** Asks for a refund on a paid order or booking. The refund decision is made by admin finance. */
export default function RefundRequest({ targetType, targetId, labels }: { targetType: "order" | "booking"; targetId: string; labels: Labels }) {
    const [open, setOpen] = useState(false);
    const [state, setState] = useState<"idle" | "busy" | "sent" | "failed">("idle");
    const reasonId = useId();

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const reason = String(new FormData(event.currentTarget).get("reason") ?? "").trim().slice(0, 1000);
        if (reason.length < 3) return;
        setState("busy");
        try {
            const response = await fetch("/api/refunds", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ targetType, targetId, reason })
            });
            setState(response.ok ? "sent" : "failed");
        } catch (error) {
            console.error("refund request failed", error);
            setState("failed");
        }
    }

    if (state === "sent") return <p className="auth-msg ok" role="status">{labels.sent}</p>;
    if (!open) {
        return (
            <button type="button" className="link-btn" onClick={() => setOpen(true)}>
                {labels.open}
            </button>
        );
    }
    return (
        <form onSubmit={submit} className="deletion-form" aria-label={labels.title}>
            <label htmlFor={reasonId} className="muted deletion-label">{labels.reason}</label>
            <textarea id={reasonId} name="reason" rows={2} minLength={3} maxLength={1000} required className="danger-textarea" disabled={state === "busy"} />
            <div className="danger-actions">
                <button type="submit" className="link-btn" disabled={state === "busy"} aria-busy={state === "busy"}>
                    {state === "busy" ? labels.busy : labels.submit}
                </button>
            </div>
            {state === "failed" && <p className="auth-msg err" role="alert">{labels.failed}</p>}
        </form>
    );
}
