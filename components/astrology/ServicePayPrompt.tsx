"use client";
import { useState } from "react";
import { useLang } from "@/lib/lang";
import { payFor } from "@/lib/pay-client";

type PayState = "idle" | "busy" | "paid" | "unavailable" | "failed";

/** Offers online payment for a saved service booking that carries a server-priced service. */
export default function ServicePayPrompt({ bookingId }: { bookingId: string }) {
    const { tr } = useLang();
    const [state, setState] = useState<PayState>("idle");

    const handlePay = async () => {
        setState("busy");
        setState(await payFor("booking", bookingId));
    };

    if (state === "paid") {
        return <p className="astro-muted">{tr("भुगतान सफल रहा। धन्यवाद!")}</p>;
    }

    return (
        <div className="astro-pay-prompt">
            <button type="button" className="book-btn" disabled={state === "busy"} onClick={handlePay}>
                <i className="fas fa-credit-card"></i> {state === "busy" ? tr("भुगतान खुल रहा है...") : tr("अभी भुगतान करें")}
            </button>
            {state === "unavailable" && (
                <p role="alert" className="astro-muted">{tr("भुगतान अभी उपलब्ध नहीं है। कृपया WhatsApp पर संपर्क करें।")}</p>
            )}
            {state === "failed" && <p role="alert" className="astro-muted">{tr("भुगतान विफल रहा। कृपया पुनः प्रयास करें।")}</p>}
        </div>
    );
}
