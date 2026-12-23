"use client";

import { FormEvent, ReactNode, useEffect, useState, useTransition } from "react";
import Link from "@/components/LocalLink";
import SubNavbar from "@/components/SubNavbar";
import { useLang } from "@/lib/lang";
import { PHOTO_TYPES, SECTIONS, type Field, type FieldType } from "@/lib/pandit-registration";
import { registerPandit, type PanditRegisterState } from "@/app/[lang]/pandit-register/actions";

type Props = {
    loggedInUser: { name: string; email: string; phone: string } | null;
};

const INPUT_TYPE: Partial<Record<FieldType, string>> = {
    tel: "tel",
    email: "email",
    date: "date",
    number: "number",
    rupees: "number"
};

/** Proper nouns are shown as stored, so they are not sent through tr(). */
const UNTRANSLATED_OPTIONS = new Set(["city", "languages"]);

const sectionId = (title: string) => `reg-h-${title.toLowerCase().replace(/[^a-z]+/g, "-")}`;

export default function PanditRegisterForm({ loggedInUser }: Props) {
    const { lang, tr } = useLang();
    const [pending, startTransition] = useTransition();
    const [state, setState] = useState<PanditRegisterState>({});
    const [accountReady, setAccountReady] = useState(loggedInUser !== null);

    // Focus the field at fault. The form is never reset, so typed values and the chosen photo stay put.
    useEffect(() => {
        if (state.field) document.getElementById(`reg-${state.field}`)?.focus();
    }, [state]);

    const onSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(async () => {
            const next = await registerPandit(data);
            if (next.accountCreated) setAccountReady(true);
            setState(next);
        });
    };

    const defaultFor = (name: string) => {
        if (!loggedInUser) return undefined;
        if (name === "name") return loggedInUser.name || undefined;
        if (name === "phone") return loggedInUser.phone || undefined;
        return undefined;
    };

    const errorText = (error: string) => {
        const field = SECTIONS.flatMap((s) => s.fields).find((f) => f.name === state.field);
        return tr(error, field && { label: tr(field.label), max: field.max ?? "" });
    };

    const optionLabel = (field: Field, option: string) => (UNTRANSLATED_OPTIONS.has(field.name) ? option : tr(option));

    const renderField = (field: Field): ReactNode => {
        const id = `reg-${field.name}`;
        const invalid = state.field === field.name;
        const required = field.required ? " *" : null;

        if (field.type === "chips") {
            return (
                <fieldset key={field.name} id={id} tabIndex={-1} className="pp-fieldset pp-span-2">
                    <legend>
                        {tr(field.label)}
                        {required}
                    </legend>
                    <div className="pp-chips">
                        {field.options?.map((option) => (
                            <label key={option} className="pp-chip">
                                <input type="checkbox" name={field.name} value={option} />
                                {optionLabel(field, option)}
                            </label>
                        ))}
                    </div>
                </fieldset>
            );
        }

        if (field.type === "checkbox") {
            return (
                <label key={field.name} className="pp-checkbox pp-span-2">
                    <input id={id} type="checkbox" name={field.name} />
                    {tr(field.label)}
                </label>
            );
        }

        const common = {
            id,
            name: field.name,
            required: field.required,
            "aria-invalid": invalid || undefined,
            "aria-describedby": field.type === "list" ? `${id}-hint` : undefined
        };
        const numeric = field.type === "number" || field.type === "rupees";
        const placeholder = field.placeholder ? tr(field.placeholder) : undefined;

        let control: ReactNode;
        if (field.type === "select") {
            control = (
                <select {...common} defaultValue="">
                    <option value="">{tr("Select")}</option>
                    {field.options?.map((option) => (
                        <option key={option} value={option}>
                            {optionLabel(field, option)}
                        </option>
                    ))}
                </select>
            );
        } else if (field.type === "textarea") {
            control = <textarea {...common} rows={4} maxLength={field.max} placeholder={placeholder} />;
        } else if (field.options) {
            // Text with suggestions (city): the visitor may type a city that is not listed.
            control = (
                <>
                    <input
                        {...common}
                        type="text"
                        list={`${id}-options`}
                        maxLength={field.max}
                        autoComplete="off"
                        placeholder={placeholder}
                    />
                    <datalist id={`${id}-options`}>
                        {field.options.map((option) => (
                            <option key={option} value={option} />
                        ))}
                    </datalist>
                </>
            );
        } else {
            control = (
                <input
                    {...common}
                    type={INPUT_TYPE[field.type] ?? "text"}
                    inputMode={field.type === "tel" ? "tel" : numeric ? "numeric" : undefined}
                    min={numeric ? 0 : undefined}
                    max={numeric ? field.max : undefined}
                    step={numeric ? 1 : undefined}
                    maxLength={numeric ? undefined : field.max}
                    autoComplete={field.name === "name" ? "name" : field.type === "tel" ? "tel" : undefined}
                    placeholder={placeholder}
                    defaultValue={defaultFor(field.name)}
                />
            );
        }

        return (
            <div key={field.name} className={`pp-field${field.type === "textarea" || field.type === "list" ? " pp-span-2" : ""}`}>
                <label htmlFor={id}>
                    {tr(field.label)}
                    {required}
                </label>
                {control}
                {field.type === "list" && (
                    <span id={`${id}-hint`} className="pp-hint">
                        {tr("Separate items with commas.")}
                    </span>
                )}
            </div>
        );
    };

    return (
        <div className="pp-page">
            <SubNavbar>
                <li>
                    <Link className="nav-link" href="/pandit">
                        <i className="fas fa-right-to-bracket" aria-hidden="true"></i> {tr("Pandit Login")}
                    </Link>
                </li>
                <li>
                    <Link className="nav-link" href="/pandit-booking">
                        <i className="fas fa-praying-hands" aria-hidden="true"></i> {tr("Pandit Booking")}
                    </Link>
                </li>
            </SubNavbar>

            <div className="pp-container">
                <header className="pp-hero">
                    <span className="pp-eyebrow">
                        <i className="fas fa-om" aria-hidden="true"></i>
                        {tr("Pandit Partner Portal")}
                    </span>
                    <h1 className="pp-title">{tr("Register as a Pandit")}</h1>
                    <p className="pp-subtitle">
                        {tr(
                            "Fill in your details once. Our team reviews every profile, and your listing goes live only after approval."
                        )}
                    </p>
                </header>

                <form className="pp-reg-wrap" onSubmit={onSubmit}>
                    <input type="hidden" name="lang" value={lang} />
                    <p className="pp-hint">{tr("Fields marked * are required.")}</p>

                    {state.error && (
                        <div className="pp-alert is-error" role="alert">
                            <i className="fas fa-circle-exclamation" aria-hidden="true"></i>
                            <span>{errorText(state.error)}</span>
                        </div>
                    )}
                    {state.notice && (
                        <div className="pp-alert is-info" role="status">
                            <i className="fas fa-circle-info" aria-hidden="true"></i>
                            <span>{tr(state.notice)}</span>
                        </div>
                    )}

                    {!accountReady && (
                        <section className="pp-card pp-reg-section" aria-labelledby="reg-h-login">
                            <div className="pp-sec-head">
                                <h2 id="reg-h-login">
                                    <i className="fas fa-lock" aria-hidden="true"></i>
                                    {tr("Login Account")}
                                </h2>
                            </div>
                            <p className="pp-hint">{tr("You will use this email and password to log in to your Pandit dashboard.")}</p>
                            <div className="pp-grid-2">
                                <div className="pp-field">
                                    <label htmlFor="reg-email">{tr("Email Address")} *</label>
                                    <input
                                        id="reg-email"
                                        name="email"
                                        type="email"
                                        required
                                        autoComplete="email"
                                        maxLength={200}
                                        aria-invalid={state.field === "email" || undefined}
                                        placeholder="pandit@example.com"
                                    />
                                </div>
                                <div className="pp-field">
                                    <label htmlFor="reg-password">{tr("Password (min 8 chars)")} *</label>
                                    <input
                                        id="reg-password"
                                        name="password"
                                        type="password"
                                        required
                                        minLength={8}
                                        autoComplete="new-password"
                                        maxLength={200}
                                        aria-invalid={state.field === "password" || undefined}
                                        placeholder="••••••••"
                                    />
                                </div>
                            </div>
                        </section>
                    )}

                    <section className="pp-card pp-reg-section" aria-labelledby="reg-h-photo">
                        <div className="pp-sec-head">
                            <h2 id="reg-h-photo">
                                <i className="fas fa-camera" aria-hidden="true"></i>
                                {tr("Profile Photo")}
                            </h2>
                        </div>
                        <div className="pp-field">
                            <label htmlFor="reg-photo">{tr("Photo")}</label>
                            <input
                                id="reg-photo"
                                name="photo"
                                type="file"
                                accept={PHOTO_TYPES.join(",")}
                                aria-describedby="reg-photo-hint"
                                aria-invalid={state.field === "photo" || undefined}
                            />
                            <span id="reg-photo-hint" className="pp-hint">
                                {tr("Optional. JPG, PNG or WebP, up to 4 MB.")}
                            </span>
                        </div>
                    </section>

                    {SECTIONS.map((section) => (
                        <section key={section.title} className="pp-card pp-reg-section" aria-labelledby={sectionId(section.title)}>
                            <div className="pp-sec-head">
                                <h2 id={sectionId(section.title)}>
                                    <i className={section.icon} aria-hidden="true"></i>
                                    {tr(section.title)}
                                </h2>
                            </div>
                            <div className="pp-grid-2">{section.fields.map(renderField)}</div>
                        </section>
                    ))}

                    <section className="pp-card pp-reg-section" aria-labelledby="reg-h-confirm">
                        <div className="pp-sec-head">
                            <h2 id="reg-h-confirm">
                                <i className="fas fa-file-signature" aria-hidden="true"></i>
                                {tr("Confirm and Submit")}
                            </h2>
                        </div>
                        <label className="pp-consent" htmlFor="reg-consent">
                            <input
                                id="reg-consent"
                                name="consent"
                                type="checkbox"
                                required
                                aria-invalid={state.field === "consent" || undefined}
                            />
                            <span>
                                {tr(
                                    "I confirm that the details I have entered are accurate. I allow Panditji Seva to verify them and to show my public profile to devotees after approval."
                                )}
                            </span>
                        </label>
                        <p className="pp-hint">{tr("Your profile stays hidden until our team approves it.")}</p>
                        <div className="pp-reg-actions">
                            <Link href="/pandit" className="pp-btn-ghost">
                                <i className="fas fa-right-to-bracket" aria-hidden="true"></i>
                                {tr("Already registered? Log in")}
                            </Link>
                            <button type="submit" className="pp-btn-primary" disabled={pending}>
                                <i
                                    className={pending ? "fas fa-spinner fa-spin" : "fas fa-paper-plane"}
                                    aria-hidden="true"
                                ></i>
                                {pending ? tr("Submitting...") : tr("Submit Registration")}
                            </button>
                        </div>
                    </section>
                </form>
            </div>
        </div>
    );
}
