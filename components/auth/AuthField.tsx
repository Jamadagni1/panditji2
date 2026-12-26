"use client";
import { ComponentProps, useId } from "react";
import Link from "@/components/LocalLink";
import type { authCopy } from "@/lib/auth-copy";

/** Labelled input with an icon and optional hint, shared by the password and OTP forms. */
export default function AuthField({ label, icon, hint, children, ...input }: ComponentProps<"input"> & { label: string; icon: string; hint?: string }) {
    const id = useId();
    return (
        <div className="auth-field">
            <label htmlFor={id}>{label}</label>
            <div className="auth-input">
                <i className={icon} aria-hidden="true"></i>
                <input id={id} aria-describedby={hint ? `${id}-hint` : undefined} {...input} />
                {children}
            </div>
            {hint && <small id={`${id}-hint`}>{hint}</small>}
        </div>
    );
}

/** Required Terms and Privacy consent. The server rejects any sign-up or OTP request without `consent=yes`. */
export function ConsentCheck({ c }: { c: ReturnType<typeof authCopy> }) {
    return (
        <label className="auth-consent">
            <input type="checkbox" name="consent" value="yes" required />
            <span>
                {c.consentPrefix} <Link href="/terms">{c.consentTerms}</Link> {c.consentAnd} <Link href="/privacy">{c.consentPrivacy}</Link>
            </span>
        </label>
    );
}
