"use client";
import { FormEvent, useEffect, useState } from "react";
import Link from "@/components/LocalLink";
import SubNavbar from "@/components/SubNavbar";
import { useLang } from "@/lib/lang";
import { useSiteConfig } from "@/lib/site-config";
import { VENDOR_CATEGORIES } from "@/lib/marketplace-data";
import { PANDIT_CITIES, PREFERRED_LANGUAGES } from "@/lib/pandit-booking-data";
import VendorPhotoField from "@/components/vendor/VendorPhotoField";
import "./vendor.css";

const VERIFICATION_CHECKLIST = [
    { icon: "fas fa-id-card", label: "Identity Documents (Aadhaar / PAN / Org ID)" },
    { icon: "fas fa-mobile-alt", label: "Mobile Number Verification" },
    { icon: "fas fa-university", label: "Bank Details (for payouts & settlements)" },
    { icon: "fas fa-map-marker-alt", label: "Address & Service Area Confirmation" },
    { icon: "fas fa-award", label: "Service-related Experience / References" },
    { icon: "fas fa-gopuram", label: "Temple or Organization Authorized Permission (if applicable)" }
];

const VENDOR_WORKFLOW_STEPS = [
    "Registration",
    "Admin Verification",
    "Service Listing",
    "Booking Request",
    "Accept",
    "Service Delivery",
    "Completion",
    "Payout Record"
];

type SubmittedVendor = {
    id: string;
    name: string;
    category: string;
    city: string;
    phone: string;
    email: string;
};

export default function VendorRegisterPage() {
    const { tr } = useLang();
    const { whatsapp } = useSiteConfig();

    const [loggedInUser, setLoggedInUser] = useState<{ name: string; phone: string } | null | undefined>(undefined);

    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [email, setEmail] = useState("");
    const [address, setAddress] = useState("");
    const [city, setCity] = useState(PANDIT_CITIES[0] ?? "Delhi NCR");
    const [pincode, setPincode] = useState("");
    const [category, setCategory] = useState(VENDOR_CATEGORIES[0] ?? "Pandit");
    const [experienceYears, setExperienceYears] = useState("5");
    const [languages, setLanguages] = useState<string[]>(["Hindi", "Sanskrit"]);
    const [serviceArea, setServiceArea] = useState("");
    const [bio, setBio] = useState("");
    const [kycDocUrl, setKycDocUrl] = useState("");
    const [photoUrl, setPhotoUrl] = useState("");
    const [termsAccepted, setTermsAccepted] = useState(false);
    const [bankAccountName, setBankAccountName] = useState("");
    const [bankIfsc, setBankIfsc] = useState("");
    const [bankAccountLast4, setBankAccountLast4] = useState("");

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [submitted, setSubmitted] = useState<SubmittedVendor | null>(null);

    useEffect(() => {
        fetch("/api/auth/me")
            .then((r) => (r.ok ? r.json() : { user: null }))
            .then((d) => {
                const nextUser = d?.user ?? null;
                setLoggedInUser(nextUser);
                if (nextUser) {
                    setName((prev) => prev || nextUser.name || "");
                    setPhone((prev) => prev || nextUser.phone || "");
                }
            })
            .catch(() => setLoggedInUser(null));
    }, []);

    const toggleLanguage = (item: string) => {
        setLanguages((prev) =>
            prev.includes(item) ? prev.filter((l) => l !== item) : [...prev, item]
        );
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError("");

        const trimmedName = name.trim();
        const trimmedPhone = phone.trim().replace(/[-()]/g, " ").replace(/\s+/g, " ");
        const trimmedEmail = email.trim();
        const trimmedAddress = address.trim();
        const trimmedPincode = pincode.trim();
        const trimmedArea = serviceArea.trim();
        const expNum = Number.parseInt(experienceYears, 10);

        if (!trimmedName || !trimmedPhone || !trimmedEmail || !trimmedAddress) {
            setError(tr("Please fill in your name, mobile number, email, and complete address."));
            return;
        }
        if (!/^\+?[0-9 ]{10,16}$/.test(trimmedPhone)) {
            setError(tr("Please enter a valid 10-digit mobile number (digits and optional +91 only)."));
            return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
            setError(tr("Please enter a valid email address."));
            return;
        }
        if (!/^\d{6}$/.test(trimmedPincode)) {
            setError(tr("Please enter a valid 6-digit Indian pincode."));
            return;
        }
        if (languages.length === 0) {
            setError(tr("Please select at least one language."));
            return;
        }
        if (!trimmedArea) {
            setError(tr("Please enter your service area (e.g., South Delhi, Noida, or Online Pan-India)."));
            return;
        }
        if (Number.isNaN(expNum) || expNum < 0 || expNum > 80) {
            setError(tr("Please enter valid years of experience (0 to 80)."));
            return;
        }
        const trimmedLast4 = bankAccountLast4.trim();
        if (trimmedLast4 && !/^\d{4}$/.test(trimmedLast4)) {
            setError(tr("Bank account last 4 digits must be exactly 4 numbers."));
            return;
        }
        const trimmedKycUrl = kycDocUrl.trim();
        if (trimmedKycUrl) {
            try {
                const parsed = new URL(trimmedKycUrl);
                if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
                    setError(tr("KYC document URL must start with http:// or https://."));
                    return;
                }
            } catch {
                setError(tr("Please enter a valid URL for the KYC document link."));
                return;
            }
        }

        if (!termsAccepted) {
            setError(tr("Please accept the Terms and Privacy Policy to continue."));
            return;
        }

        setSubmitting(true);
        try {
            const res = await fetch("/api/vendors/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: trimmedName,
                    phone: trimmedPhone,
                    email: trimmedEmail,
                    address: trimmedAddress,
                    city,
                    pincode: trimmedPincode,
                    category,
                    experienceYears: expNum,
                    languages,
                    serviceArea: trimmedArea,
                    bio: bio.trim() || undefined,
                    kycDocUrl: kycDocUrl.trim() || undefined,
                    bankAccountName: bankAccountName.trim() || undefined,
                    bankIfsc: bankIfsc.trim().toUpperCase() || undefined,
                    bankAccountLast4: trimmedLast4 || undefined,
                    photoUrl: photoUrl || undefined,
                    termsAccepted: true
                })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                setError(data?.error || tr("Could not submit registration. Please verify your details and try again."));
                return;
            }
            setSubmitted({
                id: String(data?.id ?? "PENDING"),
                name: trimmedName,
                category,
                city,
                phone: trimmedPhone,
                email: trimmedEmail
            });
            window.scrollTo({ top: 0, behavior: "smooth" });
        } catch {
            setError(tr("Network error while submitting your application. Please try again."));
        } finally {
            setSubmitting(false);
        }
    };

    const whatsappDigits = (whatsapp || "").replace(/\D/g, "");
    const whatsappText = submitted
        ? [
              "Namaste! I submitted a Vendor Registration on Panditji Seva.",
              `Reference ID: ${submitted.id}`,
              `Name/Org: ${submitted.name}`,
              `Category: ${submitted.category}`,
              `City: ${submitted.city}`,
              `Phone: ${submitted.phone}`
          ].join("\n")
        : "";
    const whatsappHref = whatsappDigits
        ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(whatsappText)}`
        : "";

    return (
        <>
            <SubNavbar>
                <li><Link className="nav-link" href="/">{tr("Home")}</Link></li>
                <li><Link className="nav-link" href="/become-a-partner">{tr("Partner Guide")}</Link></li>
                <li><Link className="nav-link" href="/vendor/dashboard">{tr("Vendor Dashboard")}</Link></li>
            </SubNavbar>

            <main className="mp-page">
                <div className="mp-container">
                    <header className="mp-hero">
                        <span className="mp-eyebrow">
                            <i className="fas fa-handshake" aria-hidden="true"></i>{" "}
                            {tr("Partner Onboarding · Vendor Panel")}
                        </span>
                        <h1 className="mp-title">{tr("Become a Partner / Vendor Registration")}</h1>
                        <p className="mp-subtitle">
                            {tr(
                                "Pandit, astrologer, temples, yoga trainers, religious teachers, puja product sellers, event organizers, aur pilgrimage operators apne mobile browser se register aur manage kar sakte hain."
                            )}
                        </p>
                        <div className="mp-hero-actions">
                            <Link href="/vendor/dashboard" className="mp-btn">
                                <i className="fas fa-tachometer-alt" aria-hidden="true"></i>{" "}
                                {tr("Open Vendor Dashboard")}
                            </Link>
                            <Link href="/become-a-partner" className="mp-btn-ghost">
                                <i className="fas fa-clipboard-check" aria-hidden="true"></i>{" "}
                                {tr("Verification Guidelines")}
                            </Link>
                        </div>
                    </header>

                    {/* Mandatory Verification Notice */}
                    <section className="mp-alert mp-alert-warning vd-alert-spaced">
                        <i className="fas fa-shield-alt" aria-hidden="true"></i>
                        <div>
                            <strong className="vd-alert-heading">
                                {tr("Admin Approval Required Before Listing")}
                            </strong>
                            <span>{tr("Har service provider ko Admin Approval ke baad hi website par live kiya jayega.")}</span>
                        </div>
                    </section>

                    {submitted ? (
                        <section className="mp-card mp-card-lg mp-card-featured vd-section-spaced">
                            <div className="vd-text-center">
                                <div className="vr-success-icon"
                                >
                                    <i className="fas fa-check" aria-hidden="true"></i>
                                </div>
                                <span className="mp-badge mp-badge-warning vr-badge-mb">
                                    {tr("Pending Admin Approval")}
                                </span>
                                <h2 className="mp-section-title vr-title-mb">
                                    {tr("Vendor Registration Submitted!")}
                                </h2>
                                <p className="mp-card-desc vr-centered-desc">
                                    {tr(
                                        "Thank you for applying to partner with Panditji Seva. Our team will verify your documents, experience, and service area before activating your profile."
                                    )}
                                </p>
                            </div>

                            <div className="mp-summary vr-summary">
                                <h3 className="mp-summary-title">{tr("Application Summary")}</h3>
                                <div className="mp-summary-row">
                                    <span>{tr("Reference ID")}</span>
                                    <code className="vr-code">
                                        {submitted.id}
                                    </code>
                                </div>
                                <div className="mp-summary-row">
                                    <span>{tr("Status")}</span>
                                    <span className="mp-badge mp-badge-warning">{tr("Pending Admin Approval")}</span>
                                </div>
                                <div className="mp-summary-row">
                                    <span>{tr("Name / Organization")}</span>
                                    <strong>{submitted.name}</strong>
                                </div>
                                <div className="mp-summary-row">
                                    <span>{tr("Category")}</span>
                                    <span>{submitted.category}</span>
                                </div>
                                <div className="mp-summary-row">
                                    <span>{tr("City")}</span>
                                    <span>{submitted.city}</span>
                                </div>
                                <div className="mp-summary-row">
                                    <span>{tr("Contact")}</span>
                                    <span>{submitted.phone} · {submitted.email}</span>
                                </div>
                            </div>

                            <div className="mp-inline-actions vd-actions-center">
                                <Link href="/vendor/dashboard" className="mp-btn">
                                    <i className="fas fa-columns" aria-hidden="true"></i>{" "}
                                    {tr("Go to Vendor Dashboard")}
                                </Link>
                                {whatsappHref && (
                                    <a
                                        href={whatsappHref}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="mp-btn mp-btn-whatsapp"
                                    >
                                        <i className="fab fa-whatsapp" aria-hidden="true"></i>{" "}
                                        {tr("Confirm on WhatsApp")}
                                    </a>
                                )}
                                <button
                                    type="button"
                                    className="mp-btn-ghost"
                                    onClick={() => setSubmitted(null)}
                                >
                                    {tr("Submit Another Application")}
                                </button>
                            </div>
                        </section>
                    ) : (
                        <>
                            {loggedInUser === null && (
                                <div className="mp-alert mp-alert-info vd-alert-row vd-alert-spaced">
                                    <div className="vd-inline-row">
                                        <i className="fas fa-info-circle" aria-hidden="true"></i>
                                        <span>{tr("Tip: Log in first so your application links directly to your Vendor Dashboard.")}</span>
                                    </div>
                                    <Link href="/login?next=%2Fvendor" className="mp-btn-ghost mp-btn-sm">
                                        <i className="fas fa-sign-in-alt" aria-hidden="true"></i>{" "}
                                        {tr("Login First")}
                                    </Link>
                                </div>
                            )}

                            {/* Registration Form */}
                            <section className="mp-card mp-card-lg vd-section-spaced">
                                <div>
                                    <h2 className="mp-section-title vr-title-tight">
                                        {tr("Partner Application Form")}
                                    </h2>
                                    <p className="mp-hint">
                                        {tr("Fields marked with * are required for verification.")}
                                    </p>
                                </div>

                                <form className="mp-form" onSubmit={handleSubmit} noValidate>
                                    <div className="mp-form-grid">
                                        <div className="mp-field">
                                            <label className="mp-label" htmlFor="vendor-name">
                                                {tr("Name / Organization Name")} *
                                            </label>
                                            <input
                                                id="vendor-name"
                                                className="mp-input"
                                                type="text"
                                                value={name}
                                                onChange={(e) => setName(e.target.value)}
                                                placeholder={tr("e.g., Pandit Rajesh Sharma / Shri Ganesh Mandir")}
                                                required
                                            />
                                        </div>

                                        <div className="mp-field">
                                            <label className="mp-label" htmlFor="vendor-phone">
                                                {tr("Mobile Number")} *
                                            </label>
                                            <input
                                                id="vendor-phone"
                                                className="mp-input"
                                                type="tel"
                                                value={phone}
                                                onChange={(e) => setPhone(e.target.value)}
                                                placeholder="+91 98765 43210"
                                                required
                                            />
                                        </div>

                                        <div className="mp-field">
                                            <label className="mp-label" htmlFor="vendor-email">
                                                {tr("Email Address")} *
                                            </label>
                                            <input
                                                id="vendor-email"
                                                className="mp-input"
                                                type="email"
                                                value={email}
                                                onChange={(e) => setEmail(e.target.value)}
                                                placeholder="partner@example.com"
                                                required
                                            />
                                        </div>

                                        <div className="mp-field">
                                            <label className="mp-label" htmlFor="vendor-category">
                                                {tr("Service Category")} *
                                            </label>
                                            <select
                                                id="vendor-category"
                                                className="mp-select"
                                                value={category}
                                                onChange={(e) => setCategory(e.target.value)}
                                                required
                                            >
                                                {VENDOR_CATEGORIES.map((cat) => (
                                                    <option key={cat} value={cat}>
                                                        {tr(cat)}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div className="mp-field">
                                            <label className="mp-label" htmlFor="vendor-city">
                                                {tr("Primary City")} *
                                            </label>
                                            <select
                                                id="vendor-city"
                                                className="mp-select"
                                                value={city}
                                                onChange={(e) => setCity(e.target.value)}
                                                required
                                            >
                                                {PANDIT_CITIES.map((c) => (
                                                    <option key={c} value={c}>
                                                        {tr(c)}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div className="mp-field">
                                            <label className="mp-label" htmlFor="vendor-pincode">
                                                {tr("Pincode")} *
                                            </label>
                                            <input
                                                id="vendor-pincode"
                                                className="mp-input"
                                                type="text"
                                                inputMode="numeric"
                                                maxLength={6}
                                                value={pincode}
                                                onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                                                placeholder="110001"
                                                required
                                            />
                                        </div>

                                        <div className="mp-field">
                                            <label className="mp-label" htmlFor="vendor-experience">
                                                {tr("Experience (Years)")} *
                                            </label>
                                            <input
                                                id="vendor-experience"
                                                className="mp-input"
                                                type="number"
                                                min={0}
                                                max={80}
                                                value={experienceYears}
                                                onChange={(e) => setExperienceYears(e.target.value)}
                                                required
                                            />
                                        </div>

                                        <div className="mp-field">
                                            <label className="mp-label" htmlFor="vendor-service-area">
                                                {tr("Service Area")} *
                                            </label>
                                            <input
                                                id="vendor-service-area"
                                                className="mp-input"
                                                type="text"
                                                value={serviceArea}
                                                onChange={(e) => setServiceArea(e.target.value)}
                                                placeholder={tr("e.g., South Delhi, Noida, or Online Pan-India")}
                                                required
                                            />
                                        </div>

                                        <div className="mp-field mp-field-full">
                                            <label className="mp-label" htmlFor="vendor-address">
                                                {tr("Complete Address")} *
                                            </label>
                                            <textarea
                                                id="vendor-address"
                                                className="mp-textarea"
                                                rows={3}
                                                value={address}
                                                onChange={(e) => setAddress(e.target.value)}
                                                placeholder={tr("House/Temple/Shop number, street, locality, landmark")}
                                                required
                                            />
                                        </div>

                                        <div className="mp-field mp-field-full">
                                            <span className="mp-label">{tr("Languages Spoken")} *</span>
                                            <div className="mp-chips" role="group" aria-label={tr("Languages Spoken")}>
                                                {PREFERRED_LANGUAGES.map((item) => {
                                                    const active = languages.includes(item);
                                                    return (
                                                        <button
                                                            key={item}
                                                            type="button"
                                                            aria-pressed={active}
                                                            className={`mp-chip-btn ${active ? "mp-chip-active" : ""}`}
                                                            onClick={() => toggleLanguage(item)}
                                                        >
                                                            {active ? "✓ " : ""}
                                                            {tr(item)}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        <div className="mp-field mp-field-full">
                                            <label className="mp-label" htmlFor="vendor-bio">
                                                {tr("Bio / Services & Specialties (Optional)")}
                                            </label>
                                            <textarea
                                                id="vendor-bio"
                                                className="mp-textarea"
                                                rows={3}
                                                value={bio}
                                                onChange={(e) => setBio(e.target.value)}
                                                placeholder={tr(
                                                    "Briefly describe your Vedic lineage, ceremonies, temple authorization, products, or teaching experience."
                                                )}
                                            />
                                        </div>

                                        <div className="mp-field mp-field-full">
                                            <label className="mp-label" htmlFor="vendor-kyc">
                                                {tr("Profile Photo / Identity Document URL (Optional)")}
                                            </label>
                                            <input
                                                id="vendor-kyc"
                                                className="mp-input"
                                                type="url"
                                                value={kycDocUrl}
                                                onChange={(e) => setKycDocUrl(e.target.value)}
                                                placeholder="https://drive.google.com/..."
                                            />
                                            <span className="mp-hint">
                                                {tr(
                                                    "Share a secure link to your profile photo/logo, ID proof, or Temple authorization letter (or submit during Admin verification call)."
                                                )}
                                            </span>
                                        </div>
                                    </div>

                                    {loggedInUser && (
                                        <div className="mp-summary">
                                            <VendorPhotoField
                                                label={tr("Profile Photo / Logo (Optional)")}
                                                value={photoUrl}
                                                onChange={setPhotoUrl}
                                                hint="JPEG, PNG or WebP, up to 3 MB."
                                            />
                                        </div>
                                    )}

                                    {/* Bank details section */}
                                    <div className="mp-summary">
                                        <h3 className="mp-summary-title">
                                            <i className="fas fa-university vr-icon-gap" aria-hidden="true"></i>
                                            {tr("Bank / Payout Details (Optional)")}
                                        </h3>
                                        <p className="mp-hint vr-hint-mb">
                                            {tr(
                                                "For security, only enter account holder name, IFSC, and the last 4 digits here. Full bank verification happens offline prior to payout settlement."
                                            )}
                                        </p>
                                        <div className="mp-grid mp-grid-3">
                                            <div className="mp-field">
                                                <label className="mp-label" htmlFor="bank-name">{tr("Account Holder Name")}</label>
                                                <input
                                                    id="bank-name"
                                                    className="mp-input"
                                                    type="text"
                                                    value={bankAccountName}
                                                    onChange={(e) => setBankAccountName(e.target.value)}
                                                    placeholder={tr("Name as on bank passbook")}
                                                />
                                            </div>
                                            <div className="mp-field">
                                                <label className="mp-label" htmlFor="bank-ifsc">{tr("IFSC Code")}</label>
                                                <input
                                                    id="bank-ifsc"
                                                    className="mp-input"
                                                    type="text"
                                                    maxLength={11}
                                                    value={bankIfsc}
                                                    onChange={(e) => setBankIfsc(e.target.value.toUpperCase())}
                                                    placeholder="SBIN0001234"
                                                />
                                            </div>
                                            <div className="mp-field">
                                                <label className="mp-label" htmlFor="bank-last4">{tr("Account Last 4 Digits")}</label>
                                                <input
                                                    id="bank-last4"
                                                    className="mp-input"
                                                    type="text"
                                                    inputMode="numeric"
                                                    maxLength={4}
                                                    value={bankAccountLast4}
                                                    onChange={(e) => setBankAccountLast4(e.target.value.replace(/\D/g, "").slice(0, 4))}
                                                    placeholder="1234"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {error && (
                                        <div className="mp-alert mp-alert-error" role="alert">
                                            <i className="fas fa-exclamation-triangle" aria-hidden="true"></i>
                                            <span>{error}</span>
                                        </div>
                                    )}

                                    <div className="mp-field mp-field-full">
                                        <label className="mp-checkbox-row">
                                            <input
                                                type="checkbox"
                                                checked={termsAccepted}
                                                onChange={(e) => setTermsAccepted(e.target.checked)}
                                                required
                                            />
                                            <span>
                                                {tr("I agree to the")}{" "}
                                                <Link href="/terms" target="_blank" rel="noopener noreferrer">{tr("Terms & Conditions")}</Link>
                                                {" "}{tr("and")}{" "}
                                                <Link href="/privacy" target="_blank" rel="noopener noreferrer">{tr("Privacy Policy")}</Link>
                                                {tr(". I confirm the details above are true.")}
                                            </span>
                                        </label>
                                    </div>

                                    <div className="mp-inline-actions">
                                        <button type="submit" className="mp-btn" disabled={submitting || !termsAccepted}>
                                            <i className={submitting ? "fas fa-spinner fa-spin" : "fas fa-paper-plane"} aria-hidden="true"></i>{" "}
                                            {submitting ? tr("Submitting Application...") : tr("Submit Partner Registration")}
                                        </button>
                                        <span className="mp-hint">
                                            {tr("Status starts as Pending until Admin verification is completed.")}
                                        </span>
                                    </div>
                                </form>
                            </section>
                        </>
                    )}

                    {/* Verification Checklist */}
                    <section className="mp-section">
                        <div className="mp-section-head">
                            <h2 className="mp-section-title">{tr("Verification Requirements")}</h2>
                        </div>
                        <div className="mp-grid mp-grid-3">
                            {VERIFICATION_CHECKLIST.map((item) => (
                                <div key={item.label} className="mp-card vr-check-card">
                                    <span className="mp-card-icon">
                                        <i className={item.icon} aria-hidden="true"></i>
                                    </span>
                                    <span className="vr-check-label">{tr(item.label)}</span>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* Vendor Workflow Stepper */}
                    <section className="mp-card mp-card-lg">
                        <h2 className="mp-section-title vr-title-tight">
                            {tr("Vendor Workflow")}
                        </h2>
                        <ol className="mp-stepper">
                            {VENDOR_WORKFLOW_STEPS.map((step, idx) => (
                                <li key={step} className="mp-step">
                                    <span className="mp-step-num">{idx + 1}</span>
                                    <span className="mp-step-title">{tr(step)}</span>
                                </li>
                            ))}
                        </ol>
                        <p className="mp-hint">
                            <Link href="/vendor/dashboard" className="vd-link-gold">
                                {tr("Existing partners: access your Vendor Dashboard")}
                            </Link>
                        </p>
                    </section>
                </div>
            </main>
        </>
    );
}
