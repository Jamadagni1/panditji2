"use client";
import { FormEvent, useEffect, useState } from "react";
import { loginHref, readReturnSelection } from "@/lib/booking-return";
import Link from "@/components/LocalLink";
import SubNavbar from "@/components/SubNavbar";
import { useLang } from "@/lib/lang";
import { Lang, localeOf } from "@/lib/i18n/config";
import { useSiteConfig } from "@/lib/site-config";
import { authCopy } from "@/lib/auth-copy";
import { useCart, type CartItem } from "@/lib/cart";
import { payFor } from "@/lib/pay-client";

type PaymentMethod = "upi" | "debit_card" | "credit_card" | "net_banking";

type PayState = "idle" | "paying" | "paid" | "failed" | "unavailable";

type AppliedCoupon = {
    code: string;
    discountPaise: number;
    message: string;
};

type OrderConfirmation = {
    id: string;
    totalPaise: number;
    discountPaise: number;
    fullName: string;
    phone: string;
    address: string;
    city: string;
    pincode: string;
    paymentMethod: PaymentMethod;
    couponCode: string | null;
    items: CartItem[];
};

const PAYMENT_METHODS: { key: PaymentMethod; label: string; desc: string; icon: string }[] = [
    { key: "upi", label: "UPI", desc: "Google Pay, PhonePe, Paytm, BHIM", icon: "fa-mobile-alt" },
    { key: "debit_card", label: "Debit Card", desc: "Visa, RuPay, Mastercard", icon: "fa-credit-card" },
    { key: "credit_card", label: "Credit Card", desc: "All major credit cards", icon: "fa-credit-card" },
    { key: "net_banking", label: "Net Banking", desc: "SBI, HDFC, ICICI, Axis & more", icon: "fa-university" }
];

const PAY_STATUS: Record<Exclude<PayState, "idle">, { icon: string; text: string }> = {
    paying: { icon: "fa-circle-notch fa-spin", text: "भुगतान प्रोसेस हो रहा है..." },
    paid: { icon: "fa-check-circle", text: "भुगतान सफल हुआ" },
    failed: { icon: "fa-exclamation-triangle", text: "भुगतान पूरा नहीं हुआ" },
    unavailable: { icon: "fa-info-circle", text: "ऑनलाइन भुगतान अभी उपलब्ध नहीं है" }
};

function formatInr(paise: number, lang: Lang): string {
    const rupees = Math.round(paise / 100);
    return `₹${new Intl.NumberFormat(localeOf(lang)).format(rupees)}`;
}

function methodLabel(method: PaymentMethod): string {
    return PAYMENT_METHODS.find((m) => m.key === method)?.label ?? method;
}

export default function CheckoutPage() {
    const { lang, tr } = useLang();
    const { whatsapp } = useSiteConfig();
    const copy = authCopy(lang, tr);
    const {
        items,
        subtotalPaise,
        serviceChargePaise,
        deliveryChargePaise,
        clearCart
    } = useCart();

    const [user, setUser] = useState<{ name: string; phone: string } | null | undefined>(undefined);
    const [fullName, setFullName] = useState("");
    const [phone, setPhone] = useState("");
    const [address, setAddress] = useState("");
    const [city, setCity] = useState("");
    const [pincode, setPincode] = useState("");
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("upi");

    const [couponInput, setCouponInput] = useState("");
    const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
    const [couponLoading, setCouponLoading] = useState(false);
    const [couponError, setCouponError] = useState("");
    const [queryCoupon, setQueryCoupon] = useState("");

    const [referralInput, setReferralInput] = useState("");
    const [payState, setPayState] = useState<PayState>("idle");

    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState("");
    const [confirmation, setConfirmation] = useState<OrderConfirmation | null>(null);

    const hasProducts = items.some((item) => item.kind === "product");
    const discountPaise = appliedCoupon?.discountPaise ?? 0;
    const totalPaise = Math.max(0, subtotalPaise + serviceChargePaise + deliveryChargePaise - discountPaise);

    // Check login status and prefill contact details.
    useEffect(() => {
        fetch("/api/auth/me")
            .then((r) => r.json())
            .then((d) => {
                setUser(d.user ?? null);
                if (d.user?.name) setFullName((prev) => prev || d.user.name);
                if (d.user?.phone) setPhone((prev) => prev || d.user.phone);
            })
            .catch(() => setUser(null));
    }, []);

    // Read ?coupon= from URL after mount so SSR and hydration stay consistent.
    useEffect(() => {
        const code = new URLSearchParams(window.location.search).get("coupon")?.trim().toUpperCase() ?? "";
        if (code) {
            setCouponInput(code);
            setQueryCoupon(code);
        }
    }, []);

    // Validate coupon from query param once cart subtotal is hydrated.
    useEffect(() => {
        if (!queryCoupon || subtotalPaise <= 0) return;
        let cancelled = false;
        fetch("/api/coupons/validate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code: queryCoupon, subtotalPaise })
        })
            .then((r) => r.json())
            .then((data) => {
                if (cancelled) return;
                if (data?.valid) {
                    setAppliedCoupon({
                        code: data.code || queryCoupon,
                        discountPaise: Number(data.discountPaise) || 0,
                        message: data.message || "Coupon applied."
                    });
                    setCouponError("");
                } else {
                    setCouponError(data?.message || tr("Invalid or expired coupon code."));
                }
            })
            .catch(() => {
                // User can re-apply manually.
            })
            .finally(() => {
                if (!cancelled) setQueryCoupon("");
            });
        return () => {
            cancelled = true;
        };
    }, [queryCoupon, subtotalPaise, tr]);

    const handleApplyCoupon = async () => {
        const code = couponInput.trim().toUpperCase();
        if (!code) {
            setCouponError(tr("Please enter a coupon code."));
            return;
        }
        setCouponLoading(true);
        setCouponError("");
        try {
            const res = await fetch("/api/coupons/validate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ code, subtotalPaise })
            });
            const data = await res.json();
            if (res.ok && data?.valid) {
                setAppliedCoupon({
                    code: data.code || code,
                    discountPaise: Number(data.discountPaise) || 0,
                    message: data.message || "Coupon applied successfully."
                });
                setCouponInput(data.code || code);
            } else {
                setAppliedCoupon(null);
                setCouponError(data?.message || tr("Invalid or expired coupon code."));
            }
        } catch {
            setCouponError(tr("Could not validate coupon right now. Please try again."));
        } finally {
            setCouponLoading(false);
        }
    };

    const runOnlinePayment = async (orderId: string) => {
        setPayState("paying");
        const result = await payFor("order", orderId);
        setPayState(result === "paid" ? "paid" : result === "unavailable" ? "unavailable" : "failed");
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (submitting || items.length === 0) return;

        setSubmitting(true);
        setSubmitError("");
        const itemsSnapshot = [...items];

        try {
            const res = await fetch("/api/orders", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    fullName: fullName.trim(),
                    phone: phone.trim(),
                    address: address.trim(),
                    city: city.trim(),
                    pincode: pincode.trim(),
                    items: itemsSnapshot,
                    couponCode: appliedCoupon?.code || undefined,
                    referralCode: referralInput.trim().toUpperCase() || undefined,
                    lang
                })
            });
            const data = await res.json();
            if (!res.ok || !data?.ok) {
                setSubmitError(
                    data?.code === "unknown_item"
                        ? tr("Some items in your cart are no longer available. Please remove them and try again.")
                        : data?.code === "invalid_referral"
                            ? tr("Referral code is not valid.")
                            : data?.error || data?.message || tr("Could not place your order. Please verify details and try again.")
                );
                setSubmitting(false);
                return;
            }

            const orderId = String(data.id ?? "");
            setConfirmation({
                id: orderId,
                totalPaise: Number(data.totalPaise ?? totalPaise),
                discountPaise: Number(data.discountPaise ?? discountPaise),
                fullName: fullName.trim(),
                phone: phone.trim(),
                address: address.trim(),
                city: city.trim(),
                pincode: pincode.trim(),
                paymentMethod,
                couponCode: appliedCoupon?.code ?? null,
                items: itemsSnapshot
            });
            clearCart();
            if (orderId) void runOnlinePayment(orderId);
        } catch {
            setSubmitError(tr("Network error while submitting your order. Please try again."));
        } finally {
            setSubmitting(false);
        }
    };

    const buildWhatsAppHref = (conf: OrderConfirmation) => {
        const lines = [
            tr("नमस्ते! मैंने एक नया ऑर्डर/बुकिंग अनुरोध भेजा है:"),
            "",
            `Order ID: ${conf.id || "Pending"}`,
            `Payment Status: ${payState === "paid" ? "Paid online" : "Unpaid Request"} (Preferred: ${methodLabel(conf.paymentMethod)})`,
            `Name: ${conf.fullName}`,
            `Phone: ${conf.phone}`,
            `Address: ${conf.address}, ${conf.city} - ${conf.pincode}`,
            "",
            "Items:",
            ...conf.items.map((i) => `- ${i.name} x${i.qty} (${formatInr(i.pricePaise * i.qty, lang)})`)
        ];
        if (conf.couponCode && conf.discountPaise > 0) {
            lines.push(`Coupon (${conf.couponCode}): -${formatInr(conf.discountPaise, lang)}`);
        }
        lines.push(`Total Payable: ${formatInr(conf.totalPaise, lang)}`);
        return `https://wa.me/${whatsapp}?text=${encodeURIComponent(lines.join("\n"))}`;
    };

    return (
        <div className="mp-page">
            <SubNavbar>
                <li><Link className="nav-link" href="/cart">{tr("Cart")}</Link></li>
                <li><Link className="nav-link" href="/services">{tr("Services")}</Link></li>
                <li><Link className="nav-link" href="/track-booking">{tr("Track Booking")}</Link></li>
                <li><Link className="nav-link" href="/">{tr("Home")}</Link></li>
            </SubNavbar>

            <main className="mp-container">
                <section className="mp-hero">
                    <span className="mp-eyebrow">
                        <i className="fas fa-lock"></i> {tr("Secure Checkout")}
                    </span>
                    <h1 className="mp-title">{tr("Checkout & Payment")}</h1>
                    <p className="mp-subtitle">
                        {tr("Enter your delivery or service address, review the order summary, and confirm your booking request.")}
                    </p>
                </section>

                {confirmation ? (
                    <section className="mp-card mp-card-lg mp-card-featured co-narrow">
                        <div className="mp-text-center">
                            <i className="fas fa-check-circle co-success-icon"></i>
                            <h2 className="mp-section-title mp-mt-md">
                                {tr("Order Request Received")}
                            </h2>
                            <p className="mp-card-desc mp-narrow-text">
                                {payState === "paid"
                                    ? tr("भुगतान प्राप्त हुआ। हमारी टीम WhatsApp पर बुकिंग की पुष्टि करेगी।")
                                    : tr("Your order has been saved as an unpaid request. Please confirm payment and scheduling with our team on WhatsApp.")}
                            </p>
                            {payState !== "idle" && (
                                <div
                                    className={`co-pay-status co-pay-${payState}`}
                                    role={payState === "failed" || payState === "unavailable" ? "alert" : "status"}
                                    aria-live="polite"
                                >
                                    <i className={`fas ${PAY_STATUS[payState].icon}`} aria-hidden="true"></i>
                                    <span>{tr(PAY_STATUS[payState].text)}</span>
                                </div>
                            )}
                            {payState === "failed" && (
                                <>
                                    <p className="mp-error">{tr("भुगतान पूरा नहीं हुआ। दोबारा प्रयास करें या WhatsApp पर पुष्टि करें।")}</p>
                                    <div className="mp-inline-actions mp-actions-center">
                                        <button type="button" className="mp-btn" onClick={() => void runOnlinePayment(confirmation.id)}>
                                            <i className="fas fa-lock"></i> {tr("ऑनलाइन भुगतान करें")}
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>

                        <div className="mp-grid-2 co-confirm-meta">
                            <div>
                                <span className="mp-hint">{tr("Order ID")}</span>
                                <strong className="co-mono">{confirmation.id || tr("Pending")}</strong>
                            </div>
                            <div>
                                <span className="mp-hint">{tr("Payment Status")}</span>
                                <div>
                                    <span className={`mp-badge ${payState === "paid" ? "mp-badge-success" : "mp-badge-warning"}`}>
                                        {payState === "paid" ? tr("भुगतान हुआ") : tr("Unpaid Request")}
                                    </span>
                                </div>
                            </div>
                            <div>
                                <span className="mp-hint">{tr("Preferred Method")}</span>
                                <strong>{methodLabel(confirmation.paymentMethod)}</strong>
                            </div>
                            <div>
                                <span className="mp-hint">{tr("Server-Verified Total")}</span>
                                <strong className="mp-price">{formatInr(confirmation.totalPaise, lang)}</strong>
                            </div>
                        </div>

                        <div>
                            <h3 className="mp-label co-section-label">
                                {tr("Customer Address")}
                            </h3>
                            <p className="mp-card-desc">
                                <strong>{confirmation.fullName}</strong> · {confirmation.phone}<br />
                                {confirmation.address}, {confirmation.city} — {confirmation.pincode}
                            </p>
                        </div>

                        <div>
                            <h3 className="mp-label co-section-label">
                                {tr("Ordered Items")}
                            </h3>
                            <div className="co-confirm-items">
                                {confirmation.items.map((item) => (
                                    <div key={`${item.kind}-${item.id}`} className="mp-summary-row">
                                        <span>{tr(item.name)} × {item.qty}</span>
                                        <strong>{formatInr(item.pricePaise * item.qty, lang)}</strong>
                                    </div>
                                ))}
                                {confirmation.discountPaise > 0 && (
                                    <div className="mp-summary-row mp-summary-row-success">
                                        <span>{tr("Discount")} ({confirmation.couponCode})</span>
                                        <strong>− {formatInr(confirmation.discountPaise, lang)}</strong>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="mp-inline-actions mp-actions-center mp-mt-md">
                            <a
                                href={buildWhatsAppHref(confirmation)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mp-btn mp-btn-whatsapp"
                            >
                                <i className="fab fa-whatsapp"></i> {tr("Confirm on WhatsApp")}
                            </a>
                            <Link href="/track-booking" className="mp-btn-ghost">
                                <i className="fas fa-route"></i> {tr("Track Booking")}
                            </Link>
                            <Link href="/account" className="mp-btn-ghost">
                                <i className="fas fa-user"></i> {tr("My Account")}
                            </Link>
                        </div>
                    </section>
                ) : user === undefined ? (
                    <section className="mp-empty">
                        <p className="mp-card-desc">{copy.loading}</p>
                    </section>
                ) : user === null ? (
                    <section className="mp-empty">
                        <i className="fas fa-user-lock"></i>
                        <h2 className="mp-section-title">{tr("Please log in to complete checkout")}</h2>
                        <p className="mp-card-desc">{copy.loginToBook}</p>
                        <div className="mp-inline-actions mp-actions-center">
                            <Link className="mp-btn" href={loginHref("/checkout", { coupon: couponInput.trim().toUpperCase() })}>{copy.login}</Link>
                            <Link className="mp-btn-ghost" href={loginHref("/checkout", { coupon: couponInput.trim().toUpperCase() }, true)}>{copy.signup}</Link>
                        </div>
                    </section>
                ) : items.length === 0 ? (
                    <section className="mp-empty">
                        <i className="fas fa-shopping-cart"></i>
                        <h2 className="mp-section-title">{tr("Your cart is empty")}</h2>
                        <p className="mp-card-desc">
                            {tr("Add a puja service, event, pilgrimage package, or samagri item before checking out.")}
                        </p>
                        <div className="mp-inline-actions mp-actions-center">
                            <Link className="mp-btn" href="/services">{tr("Browse Services")}</Link>
                            <Link className="mp-btn-ghost" href="/samagri">{tr("Shop Samagri")}</Link>
                        </div>
                    </section>
                ) : (
                    <form className="mp-split" onSubmit={handleSubmit}>
                        <div className="mp-stack">
                            <section className="mp-card mp-card-lg mp-form">
                                <h2 className="mp-summary-title">1. {tr("Customer & Delivery Address")}</h2>

                                <div className="mp-form-grid">
                                    <div className="mp-field">
                                        <label htmlFor="co-name" className="mp-label">{tr("Full Name")} *</label>
                                        <input
                                            id="co-name"
                                            className="mp-input"
                                            type="text"
                                            required
                                            maxLength={100}
                                            value={fullName}
                                            onChange={(e) => setFullName(e.target.value)}
                                            placeholder={tr("Enter full name")}
                                        />
                                    </div>
                                    <div className="mp-field">
                                        <label htmlFor="co-phone" className="mp-label">{tr("Mobile Number")} *</label>
                                        <input
                                            id="co-phone"
                                            className="mp-input"
                                            type="tel"
                                            required
                                            pattern="\+?[0-9 ]{10,15}"
                                            value={phone}
                                            onChange={(e) => setPhone(e.target.value)}
                                            placeholder="+91 9876543210"
                                            autoComplete="tel"
                                        />
                                    </div>
                                </div>

                                <div className="mp-field">
                                    <label htmlFor="co-address" className="mp-label">{tr("Complete Address")} *</label>
                                    <textarea
                                        id="co-address"
                                        className="mp-textarea"
                                        required
                                        rows={3}
                                        maxLength={500}
                                        value={address}
                                        onChange={(e) => setAddress(e.target.value)}
                                        placeholder={tr("House/Flat No., Street, Landmark, Locality")}
                                    />
                                </div>

                                <div className="mp-form-grid">
                                    <div className="mp-field">
                                        <label htmlFor="co-city" className="mp-label">{tr("City")} *</label>
                                        <input
                                            id="co-city"
                                            className="mp-input"
                                            type="text"
                                            required
                                            maxLength={80}
                                            value={city}
                                            onChange={(e) => setCity(e.target.value)}
                                            placeholder={tr("e.g. Delhi, Varanasi, Mumbai")}
                                        />
                                    </div>
                                    <div className="mp-field">
                                        <label htmlFor="co-pincode" className="mp-label">{tr("Pincode")} *</label>
                                        <input
                                            id="co-pincode"
                                            className="mp-input"
                                            type="text"
                                            required
                                            inputMode="numeric"
                                            pattern="[0-9]{6}"
                                            maxLength={6}
                                            value={pincode}
                                            onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                                            placeholder="110001"
                                        />
                                    </div>
                                </div>
                            </section>

                            <section className="mp-card mp-card-lg">
                                <h2 className="mp-summary-title">2. {tr("Payment Method")}</h2>

                                <div className="mp-alert mp-alert-warning" role="note">
                                    <i className="fas fa-info-circle"></i>
                                    <span>
                                        <strong>{tr("Payment Gateway Notice")}:</strong>{" "}
                                        {tr("ऑर्डर देने के बाद UPI, कार्ड या नेट बैंकिंग से ऑनलाइन भुगतान करें। ऑनलाइन भुगतान उपलब्ध न हो तो आपका ऑर्डर सुरक्षित है और WhatsApp पर पुष्टि होगी।")}
                                    </span>
                                </div>

                                <div className="mp-radio-grid" role="radiogroup" aria-label={tr("Payment Method")}>
                                    {PAYMENT_METHODS.map((m) => {
                                        const selected = paymentMethod === m.key;
                                        return (
                                            <label
                                                key={m.key}
                                                className={`mp-radio-card${selected ? " mp-radio-card-active" : ""}`}
                                            >
                                                <input
                                                    type="radio"
                                                    name="paymentMethod"
                                                    value={m.key}
                                                    checked={selected}
                                                    onChange={() => setPaymentMethod(m.key)}
                                                />
                                                <i className={`fas ${m.icon} co-method-icon`}></i>
                                                <div className="co-method-body">
                                                    <div className="co-method-label">{tr(m.label)}</div>
                                                    <div className="co-method-desc">{tr(m.desc)}</div>
                                                </div>
                                            </label>
                                        );
                                    })}
                                </div>
                            </section>
                        </div>

                        <aside className="mp-col">
                            <div className="mp-summary mp-summary-sticky">
                                <h2 className="mp-summary-title">
                                    <i className="fas fa-receipt"></i> {tr("Booking & Order Summary")}
                                </h2>

                                <div className="co-mini-items">
                                    {items.map((item) => (
                                        <div key={`${item.kind}-${item.id}`} className="mp-summary-row co-mini-item">
                                            <div>
                                                <div className="co-item-name">{tr(item.name)}</div>
                                                <div className="mp-hint">{tr("Qty")}: {item.qty}</div>
                                            </div>
                                            <strong>
                                                {formatInr(item.pricePaise * item.qty, lang)}
                                            </strong>
                                        </div>
                                    ))}
                                </div>

                                <div className="mp-field">
                                    <label htmlFor="co-coupon" className="mp-label">{tr("Coupon Code")}</label>
                                    <div className="co-coupon-row">
                                        <input
                                            id="co-coupon"
                                            className="mp-input"
                                            type="text"
                                            value={couponInput}
                                            onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                                            placeholder="SANATAN10"
                                            maxLength={32}
                                        />
                                        <button
                                            type="button"
                                            className="mp-btn-ghost"
                                            onClick={handleApplyCoupon}
                                            disabled={couponLoading}
                                        >
                                            {couponLoading ? tr("Checking...") : tr("Apply")}
                                        </button>
                                    </div>
                                    {couponError && <p className="mp-error">{couponError}</p>}
                                    {appliedCoupon && (
                                        <p className="mp-hint mp-success-text">
                                            <i className="fas fa-tag"></i> {appliedCoupon.code}: {appliedCoupon.message}{" "}
                                            <button
                                                type="button"
                                                className="co-clear-coupon"
                                                onClick={() => setAppliedCoupon(null)}
                                            >
                                                {tr("Remove")}
                                            </button>
                                        </p>
                                    )}
                                </div>

                                <div className="mp-field">
                                    <label htmlFor="co-referral" className="mp-label">{tr("रेफरल कोड (वैकल्पिक)")}</label>
                                    <input
                                        id="co-referral"
                                        className="mp-input"
                                        type="text"
                                        value={referralInput}
                                        onChange={(e) => setReferralInput(e.target.value.toUpperCase())}
                                        maxLength={40}
                                        autoComplete="off"
                                    />
                                </div>

                                <hr className="mp-divider mp-divider-tight" />

                                <div className="mp-summary-row">
                                    <span>{tr("Subtotal")}</span>
                                    <span>{formatInr(subtotalPaise, lang)}</span>
                                </div>
                                <div className="mp-summary-row">
                                    <span>{tr("Service Charges (5%)")}</span>
                                    <span>{formatInr(serviceChargePaise, lang)}</span>
                                </div>
                                {hasProducts && (
                                    <div className="mp-summary-row">
                                        <span>{tr("Delivery Charges")}</span>
                                        <span>{deliveryChargePaise === 0 ? tr("Free") : formatInr(deliveryChargePaise, lang)}</span>
                                    </div>
                                )}
                                {discountPaise > 0 && (
                                    <div className="mp-summary-row mp-summary-row-success">
                                        <span>{tr("Discount")} ({appliedCoupon?.code})</span>
                                        <span>− {formatInr(discountPaise, lang)}</span>
                                    </div>
                                )}
                                <div className="mp-summary-total">
                                    <span>{tr("Total Amount")}</span>
                                    <strong>{formatInr(totalPaise, lang)}</strong>
                                </div>

                                <div className="mp-summary-row">
                                    <span>{tr("Payment Status")}</span>
                                    <span className="mp-badge mp-badge-warning">{tr("Unpaid Request")}</span>
                                </div>

                                {submitError && (
                                    <div className="mp-alert mp-alert-error" role="alert">
                                        <i className="fas fa-exclamation-triangle"></i>
                                        <span>{submitError}</span>
                                    </div>
                                )}

                                <button type="submit" className="mp-btn mp-btn-block" disabled={submitting}>
                                    <i className="fas fa-check-circle"></i>{" "}
                                    {submitting ? tr("Submitting Order...") : tr("Place Order Request")}
                                </button>

                                <Link href="/cart" className="mp-btn-ghost mp-btn-block mp-btn-sm">
                                    <i className="fas fa-arrow-left"></i> {tr("Back to Cart")}
                                </Link>
                            </div>
                        </aside>
                    </form>
                )}
            </main>

        </div>
    );
}
