"use client";
import { ComponentProps, useActionState, useId, useState } from "react";
import Link from "@/components/LocalLink";
import { useLang } from "@/lib/lang";
import { authCopy } from "@/lib/auth-copy";
import { login, signup, type AuthState } from "@/app/[lang]/login/actions";

export type AuthTab = "login" | "signup";

const EMPTY: AuthState = {};

function Field({ label, icon, hint, children, ...input }: ComponentProps<"input"> & { label: string; icon: string; hint?: string }) {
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

/** Login and signup in one card. Typed values live here, so they survive an error and a tab switch. */
export default function AuthPanel({ next, initialTab }: { next: string; initialTab: AuthTab }) {
    const { lang } = useLang();
    const c = authCopy(lang);
    const [tab, setTab] = useState<AuthTab>(initialTab);
    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [visible, setVisible] = useState(false);
    const [loginState, loginAction, loginPending] = useActionState(login, EMPTY);
    const [signupState, signupAction, signupPending] = useActionState(signup, EMPTY);

    const isLogin = tab === "login";
    const pending = loginPending || signupPending;
    const error = pending ? undefined : (isLogin ? loginState : signupState).error;
    const created = !isLogin && !pending && signupState.notice === "confirm";

    return (
        <section className="auth-shell">
            <aside className="auth-aside">
                <i className="fas fa-om auth-aside-mark" aria-hidden="true"></i>
                <p className="auth-aside-title">{c.asideTitle}</p>
                <ul>
                    {c.benefits.map((benefit) => (
                        <li key={benefit}>
                            <i className="fas fa-check" aria-hidden="true"></i> {benefit}
                        </li>
                    ))}
                </ul>
            </aside>

            <div className="auth-main">
                <div className="auth-tabs" role="group" aria-label={`${c.login} / ${c.signup}`}>
                    <button type="button" aria-pressed={isLogin} disabled={pending} onClick={() => setTab("login")}>{c.login}</button>
                    <button type="button" aria-pressed={!isLogin} disabled={pending} onClick={() => setTab("signup")}>{c.signup}</button>
                </div>

                <h1>{isLogin ? c.loginTitle : c.signupTitle}</h1>

                {error && <p className="auth-msg err" role="alert">{c.errors[error] ?? c.errors.failed}</p>}

                {created ? (
                    <>
                        <p className="auth-msg ok" role="status">{c.confirmEmail}</p>
                        <button type="button" className="book-btn auth-submit" onClick={() => setTab("login")}>{c.login}</button>
                    </>
                ) : (
                    <form key={tab} action={isLogin ? loginAction : signupAction} className="auth-form">
                        <input type="hidden" name="lang" value={lang} />
                        <input type="hidden" name="next" value={next} />
                        {!isLogin && (
                            <>
                                <Field label={c.name} icon="fas fa-user" name="name" autoComplete="name" maxLength={100} required value={name} onChange={(e) => setName(e.target.value)} />
                                <Field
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
                            </>
                        )}
                        <Field label={c.email} icon="fas fa-envelope" type="email" name="email" autoComplete="email" maxLength={200} required value={email} onChange={(e) => setEmail(e.target.value)} />
                        <Field
                            label={c.password}
                            icon="fas fa-lock"
                            hint={isLogin ? undefined : c.passwordHint}
                            type={visible ? "text" : "password"}
                            name="password"
                            autoComplete={isLogin ? "current-password" : "new-password"}
                            minLength={isLogin ? undefined : 8}
                            maxLength={200}
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        >
                            <button type="button" className="auth-eye" aria-label={visible ? c.hidePassword : c.showPassword} onClick={() => setVisible((v) => !v)}>
                                <i className={visible ? "fas fa-eye-slash" : "fas fa-eye"} aria-hidden="true"></i>
                            </button>
                        </Field>
                        <button type="submit" className="book-btn auth-submit" disabled={pending} aria-busy={pending}>
                            {pending && <i className="fas fa-circle-notch fa-spin" aria-hidden="true"></i>}
                            {pending ? c.wait : isLogin ? c.login : c.signup}
                        </button>
                    </form>
                )}

                {!created && (
                    <p className="auth-switch">
                        {isLogin ? c.noAccount : c.haveAccount}{" "}
                        <button type="button" disabled={pending} onClick={() => setTab(isLogin ? "signup" : "login")}>{isLogin ? c.signup : c.login}</button>
                    </p>
                )}
                <p className="auth-legal">
                    <Link href="/terms">{c.terms}</Link> · <Link href="/privacy">{c.privacy}</Link>
                </p>
            </div>
        </section>
    );
}
