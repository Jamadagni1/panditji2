/** Server-only. Sends email (Resend) and SMS (MSG91 flow) when configured; otherwise does nothing. Never throws. */
export async function notify({ email, phone, subject, message }: { email?: string | null; phone?: string | null; subject: string; message: string }): Promise<void> {
    const { RESEND_API_KEY, NOTIFY_FROM_EMAIL, MSG91_AUTH_KEY, MSG91_TEMPLATE_ID } = process.env;
    const jobs: Promise<Response>[] = [];
    const post = (url: string, headers: Record<string, string>, body: unknown) =>
        fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(5000) });

    if (email && RESEND_API_KEY && NOTIFY_FROM_EMAIL) {
        jobs.push(post("https://api.resend.com/emails", { Authorization: `Bearer ${RESEND_API_KEY}` }, { from: NOTIFY_FROM_EMAIL, to: email, subject, text: message }));
    }
    const digits = (phone ?? "").replace(/\D/g, "");
    if (digits.length >= 10 && MSG91_AUTH_KEY && MSG91_TEMPLATE_ID) {
        // The DLT-approved template must contain one variable: ##message##
        jobs.push(post("https://control.msg91.com/api/v5/flow", { authkey: MSG91_AUTH_KEY }, {
            template_id: MSG91_TEMPLATE_ID,
            recipients: [{ mobiles: digits.length === 10 ? `91${digits}` : digits, message }]
        }));
    }
    for (const result of await Promise.allSettled(jobs)) {
        if (result.status === "rejected") console.error("notify failed", result.reason);
        else if (!result.value.ok) console.error("notify failed", result.value.status);
    }
}
