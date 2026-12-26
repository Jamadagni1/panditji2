"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { payFor } from "@/lib/pay-client";
import "./support.css";

type Labels = { pay: string; busy: string; unavailable: string; failed: string };

/** Pays an unpaid order or verified booking. The server prices it; the button only starts the gateway flow. */
export default function PayButton({ kind, id, labels }: { kind: "order" | "booking"; id: string; labels: Labels }) {
    const router = useRouter();
    const [state, setState] = useState<"idle" | "busy" | "unavailable" | "failed">("idle");

    async function pay() {
        setState("busy");
        let result: Awaited<ReturnType<typeof payFor>>;
        try {
            result = await payFor(kind, id);
        } catch (error) {
            console.error("payment start failed", error);
            result = "failed";
        }
        if (result === "paid") {
            setState("idle");
            router.refresh();
            return;
        }
        setState(result === "unavailable" ? "unavailable" : "failed");
    }

    return (
        <span className="pay-action">
            <button type="button" className="link-btn" disabled={state === "busy"} aria-busy={state === "busy"} onClick={pay}>
                {state === "busy" ? labels.busy : labels.pay}
            </button>
            {state === "unavailable" && <small role="alert" className="muted">{labels.unavailable}</small>}
            {state === "failed" && <small role="alert" className="muted">{labels.failed}</small>}
        </span>
    );
}
