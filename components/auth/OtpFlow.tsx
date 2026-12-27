"use client";
import { useActionState, useCallback, useEffect, useState } from "react";
import { authCopy } from "@/lib/auth-copy";
import { useLang } from "@/lib/lang";
import AuthField, { ConsentCheck } from "@/components/auth/AuthField";
import { requestOtp, verifyOtp, type AuthState } from "@/app/[lang]/login/actions";

const EMPTY: AuthState = {};
const RESEND_SECONDS = 30;

/** Step 1: mobile number (and, for sign-up, name, city, pincode and consent). Stays mounted so typed values survive "change number". */
function PhoneStep({ mode, next, onSent }: { mode: "login" | "signup"; next: string; onSent: (sent: AuthState) => void }) {
    const { lang, tr } = useLang();
    const c = authCopy(lang, tr);
    const [state, action, pending] = useActionState(requestOtp, EMPTY);
    const [name, setName] = useState("");
    const [city, setCity] = useState("");
    const [pincode, setPincode] = useState("");
    const [phone, setPhone] = useState("");

    useEffect(() => {
        if (state.notice === "otp" && state.phone) onSent(state);
    }, [state, onSent]);

    const error = pending ? undefined : state.error;
    return (
        <form action={action} className="auth-form">
            <input type="hidden" name="lang" value={lang} />
            <input type="hidden" name="next" value={next} />
            <input type="hidden" name="mode" value={mode} />
            {mode === "signup" && (
                <>
                    <AuthField label={c.name} icon="fas fa-user" name="name" autoComplete="name" maxLength={100} required value={name} onChange={(e) => setName(e.target.value)} />
                    <AuthField label={c.city} icon="fas fa-city" name="city" autoComplete="address-level2" maxLength={100} required value={city} onChange={(e) => setCity(e.target.value)} />
                    <AuthField
                        label={c.pincode}
                        icon="fas fa-map-marker-alt"
                        hint={c.pincodeHint}
                        name="pincode"
                        inputMode="numeric"
                        autoComplete="postal-code"
                        pattern="[1-9][0-9]{5}"
                        maxLength={6}
                        required
                        value={pincode}
                        onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
                    />
                    <ConsentCheck c={c} />
                </>
            )}
            <AuthField
                label={c.phone}
                icon="fas fa-phone"
                hint={c.phoneHint}
                type="tel"
                name="phone"
                autoComplete="tel"
                pattern="\+?[0-9 ]{10,15}"
                title={c.phoneHint}
                maxLength={16}
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/[^\d+ ]/g, ""))}
            />
            {error && <p className="auth-msg err" role="alert">{c.errors[error] ?? c.errors.failed}</p>}
            <button type="submit" className="book-btn auth-submit" disabled={pending} aria-busy={pending}>
                {pending && <i className="fas fa-circle-notch fa-spin" aria-hidden="true"></i>}
                {pending ? c.wait : c.sendOtp}
            </button>
        </form>
    );
}

/** Step 2: the 6-digit code. The server checks it again and re-validates the sign-up fields echoed from step 1. */
function CodeStep({ sent, mode, next, onBack }: { sent: AuthState; mode: "login" | "signup"; next: string; onBack: () => void }) {
    const { lang, tr } = useLang();
    const c = authCopy(lang, tr);
    const [state, action, pending] = useActionState(verifyOtp, EMPTY);
    const [cooldown, setCooldown] = useState(RESEND_SECONDS);
    const error = pending ? undefined : state.error;

    useEffect(() => {
        if (cooldown <= 0) return;
        const timer = window.setTimeout(() => setCooldown((s) => s - 1), 1000);
        return () => window.clearTimeout(timer);
    }, [cooldown]);
    return (
        <form action={action} className="auth-form">
            <input type="hidden" name="lang" value={lang} />
            <input type="hidden" name="next" value={next} />
            <input type="hidden" name="mode" value={mode} />
            <input type="hidden" name="phone" value={sent.phone ?? ""} />
            <input type="hidden" name="name" value={sent.name ?? ""} />
            <input type="hidden" name="city" value={sent.city ?? ""} />
            <input type="hidden" name="pincode" value={sent.pincode ?? ""} />
            <p className="auth-msg ok" role="status">{c.otpSent}</p>
            <AuthField label={c.otpCode} icon="fas fa-key" hint={c.otpCodeHint} name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required />
            {error && <p className="auth-msg err" role="alert">{c.errors[error] ?? c.errors.failed}</p>}
            <button type="submit" className="book-btn auth-submit" disabled={pending} aria-busy={pending}>
                {pending && <i className="fas fa-circle-notch fa-spin" aria-hidden="true"></i>}
                {pending ? c.wait : c.verifyOtp}
            </button>
            <p className="auth-switch">
                <button type="button" disabled={pending} onClick={onBack}>{c.changeNumber}</button>{" "}
                <button type="button" disabled={pending || cooldown > 0} onClick={onBack}>
                    {cooldown > 0 ? `${c.resendOtp} (${cooldown}s)` : c.resendOtp}
                </button>
            </p>
        </form>
    );
}

/** Mobile OTP login or sign-up. Shown only when NEXT_PUBLIC_PHONE_OTP=1. */
export default function OtpFlow({ mode, next }: { mode: "login" | "signup"; next: string }) {
    const [sent, setSent] = useState<AuthState | null>(null);
    const onSent = useCallback((state: AuthState) => setSent(state), []);
    return (
        <>
            <div hidden={sent !== null}>
                <PhoneStep mode={mode} next={next} onSent={onSent} />
            </div>
            {sent && <CodeStep key={sent.phone} sent={sent} mode={mode} next={next} onBack={() => setSent(null)} />}
        </>
    );
}
