"use client";
import { useActionState, useState } from "react";
import Link from "@/components/LocalLink";
import { useLang } from "@/lib/lang";
import { authCopy } from "@/lib/auth-copy";
import { login, signup, type AuthState } from "@/app/[lang]/login/actions";
import AuthField, { ConsentCheck } from "@/components/auth/AuthField";
import OtpFlow from "@/components/auth/OtpFlow";

export type AuthTab = "login" | "signup";

const EMPTY: AuthState = {};
/** Build-time flag. Mobile OTP needs Supabase phone auth with an SMS provider configured. */
const PHONE_OTP = process.env.NEXT_PUBLIC_PHONE_OTP === "1";

/** Login and signup in one card. Typed values live here, so they survive an error and a tab switch. */
export default function AuthPanel({ next, initialTab }: { next: string; initialTab: AuthTab }) {
    const { lang, tr } = useLang();
    const c = authCopy(lang, tr);
    const [tab, setTab] = useState<AuthTab>(initialTab);
    const [method, setMethod] = useState<"password" | "otp">("password");
    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [city, setCity] = useState("");
    const [pincode, setPincode] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [visible, setVisible] = useState(false);
    const [loginState, loginAction, loginPending] = useActionState(login, EMPTY);
    const [signupState, signupAction, signupPending] = useActionState(signup, EMPTY);

    const isLogin = tab === "login";
    const pending = loginPending || signupPending;
    const otpMode = PHONE_OTP && method === "otp";
    const error = pending || otpMode ? undefined : (isLogin ? loginState : signupState).error;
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

                {PHONE_OTP && (
                    <div className="auth-tabs" role="group" aria-label={`${c.passwordMethod} / ${c.otpMethod}`}>
                        <button type="button" aria-pressed={!otpMode} disabled={pending} onClick={() => setMethod("password")}>{c.passwordMethod}</button>
                        <button type="button" aria-pressed={otpMode} disabled={pending} onClick={() => setMethod("otp")}>{c.otpMethod}</button>
                    </div>
                )}

                <h1>{isLogin ? c.loginTitle : c.signupTitle}</h1>

                {error && <p className="auth-msg err" role="alert">{c.errors[error] ?? c.errors.failed}</p>}

                {otpMode ? (
                    <OtpFlow key={tab} mode={tab} next={next} />
                ) : created ? (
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
                                <AuthField label={c.name} icon="fas fa-user" name="name" autoComplete="name" maxLength={100} required value={name} onChange={(e) => setName(e.target.value)} />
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
                            </>
                        )}
                        <AuthField label={c.email} icon="fas fa-envelope" type="email" name="email" autoComplete="email" maxLength={200} required value={email} onChange={(e) => setEmail(e.target.value)} />
                        <AuthField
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
                        </AuthField>
                        {!isLogin && <ConsentCheck c={c} />}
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
