"use client";

import { FormEvent, useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "@/components/LocalLink";
import SubNavbar from "@/components/SubNavbar";
import { useLang } from "@/lib/lang";
import { withLang } from "@/lib/i18n/config";
import { PANDIT_CITIES, PREFERRED_LANGUAGES } from "@/lib/pandit-booking-data";
import { panditLogin, panditLogout, panditSignup, type PanditAuthState } from "@/app/[lang]/pandit/actions";

const WORKFLOW_STEPS = [
    "Signup / Login",
    "Add Your Services",
    "Superadmin Approves",
    "Go Live & Receive Bookings",
    "Accept, Perform & Earn"
];

type LoggedInUser = {
    id: string;
    email: string;
    name: string;
    phone: string;
};

type Props = {
    loggedInUser: LoggedInUser | null;
    migrationMissing?: boolean;
};

const initialState: PanditAuthState = {};

export default function PanditAuthPage({ loggedInUser, migrationMissing = false }: Props) {
    const { lang, tr } = useLang();
    const router = useRouter();
    const [tab, setTab] = useState<"login" | "signup">("login");

    const [loginState, loginAction, loginPending] = useActionState(panditLogin, initialState);
    const [signupState, signupAction, signupPending] = useActionState(panditSignup, initialState);

    // One-step onboarding form state for logged-in users who do not yet have a pandits profile row.
    const [obName, setObName] = useState(loggedInUser?.name ?? "");
    const [obPhone, setObPhone] = useState(loggedInUser?.phone ?? "");
    const [obEmail, setObEmail] = useState(loggedInUser?.email ?? "");
    const [obCity, setObCity] = useState(PANDIT_CITIES[0] ?? "Varanasi");
    const [obExp, setObExp] = useState("5");
    const [obLanguages, setObLanguages] = useState<string[]>(["Hindi", "Sanskrit"]);
    const [obSpecialties, setObSpecialties] = useState("Griha Pravesh, Satyanarayan Katha");
    const [obBio, setObBio] = useState("");
    const [obUpi, setObUpi] = useState("");
    const [obSubmitting, setObSubmitting] = useState(false);
    const [obError, setObError] = useState<string | null>(null);
    const [obSuccess, setObSuccess] = useState<string | null>(null);

    const toggleLanguage = (language: string) => {
        setObLanguages((prev) =>
            prev.includes(language) ? prev.filter((l) => l !== language) : [...prev, language]
        );
    };

    const handleOnboardingSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setObError(null);
        setObSuccess(null);

        if (!obName.trim() || !obPhone.trim() || !obCity.trim()) {
            setObError(tr("Name, phone number, and city are required."));
            return;
        }

        setObSubmitting(true);
        try {
            const res = await fetch("/api/pandit/profile", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: obName.trim(),
                    phone: obPhone.trim(),
                    email: obEmail.trim() || undefined,
                    city: obCity.trim(),
                    experienceYears: Math.max(0, Number.parseInt(obExp, 10) || 0),
                    languages: obLanguages,
                    specialties: obSpecialties
                        .split(/[\n,]+/)
                        .map((s) => s.trim())
                        .filter(Boolean),
                    bio: obBio.trim(),
                    upiId: obUpi.trim() || undefined
                })
            });
            const data = (await res.json().catch(() => ({}))) as { error?: string; ok?: boolean };
            if (!res.ok) {
                setObError(data.error || tr("Could not save your Pandit profile. Please try again."));
                return;
            }
            setObSuccess(tr("Profile created! Redirecting to your dashboard..."));
            router.push(withLang(lang, "/pandit/dashboard"));
            router.refresh();
        } catch {
            setObError(tr("Network error. Please check your connection and try again."));
        } finally {
            setObSubmitting(false);
        }
    };

    const activeError = tab === "login" ? loginState.error : signupState.error;
    const activeNotice = tab === "login" ? loginState.notice : signupState.notice;
    const crossNotice =
        tab === "login" && signupState.notice ? signupState.notice : null;

    return (
        <div className="pp-page">
            <SubNavbar>
                <li>
                    <Link className="nav-link" href="/pandit-booking">
                        <i className="fas fa-praying-hands" aria-hidden="true"></i> {tr("Pandit Booking")}
                    </Link>
                </li>
                <li>
                    <Link className="nav-link" href="/online-puja">
                        <i className="fas fa-gopuram" aria-hidden="true"></i> {tr("Online Puja")}
                    </Link>
                </li>
                <li>
                    <Link className="nav-link" href="/">
                        <i className="fas fa-arrow-left" aria-hidden="true"></i> {tr("होम वापस जाएं")}
                    </Link>
                </li>
            </SubNavbar>

            <div className="pp-container">
                {/* Hero */}
                <header className="pp-hero">
                    <span className="pp-eyebrow">
                        <i className="fas fa-om" aria-hidden="true"></i>
                        {tr("Pandit Partner Portal")}
                    </span>
                    <h1 className="pp-title">{tr("Join as a Verified Pandit")}</h1>
                    <p className="pp-subtitle">
                        {tr(
                            "Create your Acharya profile, list home and online temple puja services, get approved by our Superadmin, and manage live bookings & earnings in one mobile-friendly portal."
                        )}
                    </p>
                </header>

                {/* 5-step Workflow Stepper */}
                <section className="pp-stepper-card" aria-label={tr("How Pandit Portal works")}>
                    <div className="pp-stepper-label">
                        <i className="fas fa-route" aria-hidden="true"></i>
                        {tr("How It Works")}
                    </div>
                    <ol className="pp-stepper">
                        {WORKFLOW_STEPS.map((label, idx) => (
                            <li
                                key={label}
                                style={{ display: "flex", alignItems: "center", gap: "0.4rem", flex: 1, minWidth: 0 }}
                            >
                                <div className={`pp-step${idx === 0 ? " is-active" : ""}`}>
                                    <span className="pp-step-num">{idx + 1}</span>
                                    <span className="pp-step-text">{tr(label)}</span>
                                </div>
                                {idx < WORKFLOW_STEPS.length - 1 && (
                                    <span className="pp-step-arrow" aria-hidden="true">
                                        <i className="fas fa-chevron-right"></i>
                                    </span>
                                )}
                            </li>
                        ))}
                    </ol>
                </section>

                <div className="pp-auth-wrap">
                    {loggedInUser ? (
                        <section className="pp-card" aria-label={tr("Complete Pandit Profile")}>
                            <div className="pp-sec-head">
                                <div>
                                    <h2>
                                        <i className="fas fa-user-plus" aria-hidden="true"></i>
                                        {tr("Complete Pandit Profile")}
                                    </h2>
                                    <p className="pp-hint" style={{ marginTop: "0.25rem" }}>
                                        {tr("Signed in as")} <strong>{loggedInUser.email}</strong>.{" "}
                                        {tr("Submit your Vedic profile to send it for Superadmin approval.")}
                                    </p>
                                </div>
                                <form action={panditLogout}>
                                    <input type="hidden" name="lang" value={lang} />
                                    <button type="submit" className="pp-btn-ghost pp-btn-sm">
                                        <i className="fas fa-sign-out-alt" aria-hidden="true"></i>
                                        {tr("Logout")}
                                    </button>
                                </form>
                            </div>

                            {migrationMissing && (
                                <div className="pp-alert is-info">
                                    <i className="fas fa-database" aria-hidden="true"></i>
                                    <span>
                                        {tr(
                                            "Note: If submission fails, ensure SQL migration 20261220000200_pandit_portal.sql has been executed in Supabase."
                                        )}
                                    </span>
                                </div>
                            )}

                            {obError && (
                                <div className="pp-alert is-error" role="alert">
                                    <i className="fas fa-circle-exclamation" aria-hidden="true"></i>
                                    <span>{obError}</span>
                                </div>
                            )}
                            {obSuccess && (
                                <div className="pp-alert is-success" role="status">
                                    <i className="fas fa-circle-check" aria-hidden="true"></i>
                                    <span>{obSuccess}</span>
                                </div>
                            )}

                            <form className="pp-form" onSubmit={handleOnboardingSubmit}>
                                <div className="pp-grid-2">
                                    <div className="pp-field">
                                        <label htmlFor="ob-name">{tr("Full Name / Acharya Name")} *</label>
                                        <input
                                            id="ob-name"
                                            type="text"
                                            required
                                            value={obName}
                                            onChange={(e) => setObName(e.target.value)}
                                            placeholder={tr("e.g. Acharya Ramesh Shastri")}
                                        />
                                    </div>
                                    <div className="pp-field">
                                        <label htmlFor="ob-phone">{tr("Phone / WhatsApp Number")} *</label>
                                        <input
                                            id="ob-phone"
                                            type="tel"
                                            required
                                            value={obPhone}
                                            onChange={(e) => setObPhone(e.target.value)}
                                            placeholder="+91 98765 43210"
                                        />
                                    </div>
                                </div>

                                <div className="pp-grid-3">
                                    <div className="pp-field">
                                        <label htmlFor="ob-email">{tr("Email")}</label>
                                        <input
                                            id="ob-email"
                                            type="email"
                                            value={obEmail}
                                            onChange={(e) => setObEmail(e.target.value)}
                                        />
                                    </div>
                                    <div className="pp-field">
                                        <label htmlFor="ob-city">{tr("Primary City")} *</label>
                                        <select id="ob-city" value={obCity} onChange={(e) => setObCity(e.target.value)}>
                                            {PANDIT_CITIES.map((c) => (
                                                <option key={c} value={c}>
                                                    {c}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="pp-field">
                                        <label htmlFor="ob-exp">{tr("Experience (Years)")}</label>
                                        <input
                                            id="ob-exp"
                                            type="number"
                                            min={0}
                                            max={80}
                                            value={obExp}
                                            onChange={(e) => setObExp(e.target.value)}
                                        />
                                    </div>
                                </div>

                                <div className="pp-field">
                                    <label>{tr("Languages Known")}</label>
                                    <div className="pp-chips">
                                        {PREFERRED_LANGUAGES.map((language) => {
                                            const selected = obLanguages.includes(language);
                                            return (
                                                <button
                                                    key={language}
                                                    type="button"
                                                    className={`pp-chip${selected ? " is-selected" : ""}`}
                                                    onClick={() => toggleLanguage(language)}
                                                >
                                                    {selected && <i className="fas fa-check" aria-hidden="true"></i>}
                                                    {language}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div className="pp-field">
                                    <label htmlFor="ob-spec">{tr("Specialties / Pujas (comma-separated)")}</label>
                                    <input
                                        id="ob-spec"
                                        type="text"
                                        value={obSpecialties}
                                        onChange={(e) => setObSpecialties(e.target.value)}
                                        placeholder="Griha Pravesh, Rudrabhishek, Vastu Shanti, Vivah Sanskar"
                                    />
                                </div>

                                <div className="pp-grid-2">
                                    <div className="pp-field">
                                        <label htmlFor="ob-upi">{tr("UPI ID for Payouts (Optional)")}</label>
                                        <input
                                            id="ob-upi"
                                            type="text"
                                            value={obUpi}
                                            onChange={(e) => setObUpi(e.target.value)}
                                            placeholder="name@upi"
                                        />
                                    </div>
                                    <div className="pp-field">
                                        <label htmlFor="ob-bio">{tr("Short Bio & Vedic Qualification")}</label>
                                        <textarea
                                            id="ob-bio"
                                            value={obBio}
                                            onChange={(e) => setObBio(e.target.value)}
                                            placeholder={tr("Share your Gurukul/tradition background and ritual experience...")}
                                        />
                                    </div>
                                </div>

                                <button type="submit" className="pp-btn-primary" disabled={obSubmitting}>
                                    <i className={obSubmitting ? "fas fa-spinner fa-spin" : "fas fa-paper-plane"} aria-hidden="true"></i>
                                    {obSubmitting ? tr("Submitting Profile...") : tr("Submit Pandit Profile for Approval")}
                                </button>
                            </form>
                        </section>
                    ) : (
                        <section className="pp-card" aria-label={tr("Pandit Portal Authentication")}>
                            <div className="pp-tabs pp-tabs-full" role="tablist">
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={tab === "login"}
                                    className={`pp-tab-btn${tab === "login" ? " is-active" : ""}`}
                                    onClick={() => setTab("login")}
                                >
                                    <i className="fas fa-right-to-bracket" aria-hidden="true"></i>
                                    {tr("Pandit Login")}
                                </button>
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={tab === "signup"}
                                    className={`pp-tab-btn${tab === "signup" ? " is-active" : ""}`}
                                    onClick={() => setTab("signup")}
                                >
                                    <i className="fas fa-user-plus" aria-hidden="true"></i>
                                    {tr("Pandit Signup")}
                                </button>
                            </div>

                            {activeError && (
                                <div className="pp-alert is-error" role="alert">
                                    <i className="fas fa-circle-exclamation" aria-hidden="true"></i>
                                    <span>{tr(activeError)}</span>
                                </div>
                            )}

                            {(activeNotice || crossNotice) && (
                                <div className="pp-alert is-info" role="status">
                                    <i className="fas fa-circle-info" aria-hidden="true"></i>
                                    <span>{tr(activeNotice || crossNotice || "")}</span>
                                </div>
                            )}

                            {tab === "login" ? (
                                <form className="pp-form" action={loginAction}>
                                    <input type="hidden" name="lang" value={lang} />
                                    <div className="pp-field">
                                        <label htmlFor="pp-login-email">{tr("Email Address")} *</label>
                                        <input
                                            id="pp-login-email"
                                            name="email"
                                            type="email"
                                            required
                                            autoComplete="email"
                                            placeholder="pandit@example.com"
                                        />
                                    </div>
                                    <div className="pp-field">
                                        <label htmlFor="pp-login-password">{tr("Password")} *</label>
                                        <input
                                            id="pp-login-password"
                                            name="password"
                                            type="password"
                                            required
                                            autoComplete="current-password"
                                            placeholder="••••••••"
                                        />
                                    </div>
                                    <button type="submit" className="pp-btn-primary" disabled={loginPending}>
                                        <i
                                            className={loginPending ? "fas fa-spinner fa-spin" : "fas fa-right-to-bracket"}
                                            aria-hidden="true"
                                        ></i>
                                        {loginPending ? tr("Logging in...") : tr("Login to Pandit Dashboard")}
                                    </button>
                                    <p className="pp-hint" style={{ textAlign: "center" }}>
                                        {tr("New Acharya?")}{" "}
                                        <button
                                            type="button"
                                            onClick={() => setTab("signup")}
                                            style={{
                                                background: "none",
                                                border: "none",
                                                color: "var(--primary)",
                                                fontWeight: 700,
                                                cursor: "pointer",
                                                textDecoration: "underline"
                                            }}
                                        >
                                            {tr("Register your Pandit profile")}
                                        </button>
                                    </p>
                                </form>
                            ) : (
                                <form className="pp-form" action={signupAction}>
                                    <input type="hidden" name="lang" value={lang} />
                                    <div className="pp-grid-2">
                                        <div className="pp-field">
                                            <label htmlFor="pp-signup-name">{tr("Full Name")} *</label>
                                            <input
                                                id="pp-signup-name"
                                                name="name"
                                                type="text"
                                                required
                                                placeholder={tr("Acharya Ramesh Shastri")}
                                            />
                                        </div>
                                        <div className="pp-field">
                                            <label htmlFor="pp-signup-phone">{tr("Phone / WhatsApp")} *</label>
                                            <input
                                                id="pp-signup-phone"
                                                name="phone"
                                                type="tel"
                                                required
                                                placeholder="+91 98765 43210"
                                            />
                                        </div>
                                    </div>

                                    <div className="pp-grid-2">
                                        <div className="pp-field">
                                            <label htmlFor="pp-signup-email">{tr("Email Address")} *</label>
                                            <input
                                                id="pp-signup-email"
                                                name="email"
                                                type="email"
                                                required
                                                autoComplete="email"
                                                placeholder="pandit@example.com"
                                            />
                                        </div>
                                        <div className="pp-field">
                                            <label htmlFor="pp-signup-password">{tr("Password (min 8 chars)")} *</label>
                                            <input
                                                id="pp-signup-password"
                                                name="password"
                                                type="password"
                                                required
                                                minLength={8}
                                                autoComplete="new-password"
                                                placeholder="Minimum 8 characters"
                                            />
                                        </div>
                                    </div>

                                    <div className="pp-grid-2">
                                        <div className="pp-field">
                                            <label htmlFor="pp-signup-city">{tr("City")} *</label>
                                            <select id="pp-signup-city" name="city" defaultValue={PANDIT_CITIES[0]}>
                                                {PANDIT_CITIES.map((city) => (
                                                    <option key={city} value={city}>
                                                        {city}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="pp-field">
                                            <label htmlFor="pp-signup-exp">{tr("Experience (Years)")}</label>
                                            <input
                                                id="pp-signup-exp"
                                                name="experienceYears"
                                                type="number"
                                                min={0}
                                                max={80}
                                                defaultValue={5}
                                            />
                                        </div>
                                    </div>

                                    <div className="pp-field">
                                        <label htmlFor="pp-signup-langs">{tr("Languages (comma-separated)")}</label>
                                        <input
                                            id="pp-signup-langs"
                                            name="languages"
                                            type="text"
                                            defaultValue="Hindi, Sanskrit"
                                            placeholder="Hindi, Sanskrit, English"
                                        />
                                    </div>

                                    <div className="pp-field">
                                        <label htmlFor="pp-signup-spec">{tr("Specialties / Pujas (comma-separated)")}</label>
                                        <input
                                            id="pp-signup-spec"
                                            name="specialties"
                                            type="text"
                                            placeholder="Griha Pravesh, Satyanarayan Katha, Rudrabhishek"
                                        />
                                    </div>

                                    <div className="pp-field">
                                        <label htmlFor="pp-signup-bio">{tr("Brief Bio (Optional)")}</label>
                                        <textarea
                                            id="pp-signup-bio"
                                            name="bio"
                                            placeholder={tr("Your Vedic lineage, temple experience, or Gurukul qualification...")}
                                        />
                                    </div>

                                    <button type="submit" className="pp-btn-primary" disabled={signupPending}>
                                        <i
                                            className={signupPending ? "fas fa-spinner fa-spin" : "fas fa-user-check"}
                                            aria-hidden="true"
                                        ></i>
                                        {signupPending ? tr("Creating Account...") : tr("Create Pandit Account & Continue")}
                                    </button>
                                </form>
                            )}
                        </section>
                    )}
                </div>
            </div>
        </div>
    );
}
