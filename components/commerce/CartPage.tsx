"use client";
import { FormEvent, useEffect, useState } from "react";
import Link from "@/components/LocalLink";
import SubNavbar from "@/components/SubNavbar";
import { useLang } from "@/lib/lang";
import { Lang, localeOf } from "@/lib/i18n/config";
import { useCart, type CartItem } from "@/lib/cart";

type AppliedCoupon = {
    code: string;
    discountPaise: number;
    message: string;
};

const KIND_LABELS: Record<CartItem["kind"], { label: string; icon: string }> = {
    service: { label: "Service", icon: "fa-om" },
    product: { label: "Samagri / Product", icon: "fa-shopping-bag" },
    event: { label: "Katha / Event", icon: "fa-calendar-alt" },
    pilgrimage: { label: "Pilgrimage", icon: "fa-gopuram" }
};

function formatInr(paise: number, lang: Lang): string {
    const rupees = Math.round(paise / 100);
    return `₹${new Intl.NumberFormat(localeOf(lang)).format(rupees)}`;
}

export default function CartPage() {
    const { lang, tr } = useLang();
    const {
        items,
        itemCount,
        subtotalPaise,
        serviceChargePaise,
        deliveryChargePaise,
        removeItem,
        updateQty,
        clearCart
    } = useCart();

    const [couponInput, setCouponInput] = useState("");
    const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
    const [couponLoading, setCouponLoading] = useState(false);
    const [couponError, setCouponError] = useState("");

    const hasProducts = items.some((item) => item.kind === "product");
    const discountPaise = appliedCoupon?.discountPaise ?? 0;
    const totalPaise = Math.max(0, subtotalPaise + serviceChargePaise + deliveryChargePaise - discountPaise);

    // Re-validate applied coupon whenever the subtotal changes so the discount stays accurate.
    useEffect(() => {
        if (!appliedCoupon || subtotalPaise <= 0) {
            if (subtotalPaise <= 0 && appliedCoupon) setAppliedCoupon(null);
            return;
        }
        let cancelled = false;
        fetch("/api/coupons/validate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code: appliedCoupon.code, subtotalPaise })
        })
            .then((r) => r.json())
            .then((data) => {
                if (cancelled) return;
                if (data?.valid) {
                    setAppliedCoupon({
                        code: data.code || appliedCoupon.code,
                        discountPaise: Number(data.discountPaise) || 0,
                        message: data.message || "Coupon applied."
                    });
                    setCouponError("");
                } else {
                    setAppliedCoupon(null);
                    setCouponError(data?.message || "Coupon no longer applies to this subtotal.");
                }
            })
            .catch(() => {
                // Keep existing state on transient network failure.
            });
        return () => {
            cancelled = true;
        };
    }, [subtotalPaise, appliedCoupon?.code]);

    const handleApplyCoupon = async (e: FormEvent) => {
        e.preventDefault();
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

    const checkoutHref = appliedCoupon
        ? `/checkout?coupon=${encodeURIComponent(appliedCoupon.code)}`
        : "/checkout";

    return (
        <div className="mp-page">
            <SubNavbar>
                <li><Link className="nav-link" href="/services">{tr("Services")}</Link></li>
                <li><Link className="nav-link" href="/samagri">{tr("Samagri")}</Link></li>
                <li><Link className="nav-link" href="/track-booking">{tr("Track Booking")}</Link></li>
                <li><Link className="nav-link" href="/">{tr("Home")}</Link></li>
            </SubNavbar>

            <main className="mp-container">
                <section className="mp-hero">
                    <span className="mp-eyebrow">
                        <i className="fas fa-shopping-cart"></i> {itemCount} {tr(itemCount === 1 ? "item" : "items")}
                    </span>
                    <h1 className="mp-title">{tr("Your Sacred Cart")}</h1>
                    <p className="mp-subtitle">
                        {tr("Review your selected pujas, spiritual services, samagri products, and apply coupon discounts before checkout.")}
                    </p>
                </section>

                {items.length === 0 ? (
                    <section className="mp-empty">
                        <i className="fas fa-shopping-basket"></i>
                        <h2 className="mp-section-title">{tr("Your cart is empty")}</h2>
                        <p className="mp-card-desc" style={{ maxWidth: 520 }}>
                            {tr("Explore verified pandits, online temple pujas, astrology services, katha events, and authentic puja samagri.")}
                        </p>
                        <div className="mp-inline-actions" style={{ justifyContent: "center" }}>
                            <Link href="/services" className="mp-btn">
                                <i className="fas fa-pray"></i> {tr("Browse Services")}
                            </Link>
                            <Link href="/samagri" className="mp-btn-ghost">
                                <i className="fas fa-store"></i> {tr("Shop Puja Samagri")}
                            </Link>
                        </div>
                    </section>
                ) : (
                    <div className="mp-split">
                        <section aria-label={tr("Cart items")} style={{ minWidth: 0 }}>
                            <div className="mp-section-head">
                                <h2 className="mp-section-title">
                                    {tr("Selected Services & Products")} ({itemCount})
                                </h2>
                                <button type="button" className="mp-btn-ghost mp-btn-sm mp-btn-danger" onClick={clearCart}>
                                    <i className="fas fa-trash-alt"></i> {tr("Clear Cart")}
                                </button>
                            </div>

                            <div className="cm-item-list">
                                {items.map((item) => {
                                    const meta = KIND_LABELS[item.kind] ?? { label: "Item", icon: "fa-star" };
                                    const lineTotal = item.pricePaise * item.qty;
                                    return (
                                        <article key={`${item.kind}-${item.id}`} className="mp-card cm-item-card">
                                            <div className="cm-item-info">
                                                <span className="mp-badge mp-badge-gold">
                                                    <i className={`fas ${meta.icon}`}></i> {tr(meta.label)}
                                                </span>
                                                <h3 className="mp-card-title" style={{ marginTop: "0.45rem" }}>
                                                    {item.href ? (
                                                        <Link href={item.href} style={{ color: "inherit", textDecoration: "none" }}>
                                                            {tr(item.name)}
                                                        </Link>
                                                    ) : (
                                                        tr(item.name)
                                                    )}
                                                </h3>
                                                {item.subtitle && <p className="mp-card-desc">{tr(item.subtitle)}</p>}
                                                <p className="mp-hint">
                                                    {tr("Unit Price")}: <strong>{formatInr(item.pricePaise, lang)}</strong>
                                                </p>
                                            </div>

                                            <div className="cm-item-controls">
                                                <div className="mp-qty" role="group" aria-label={tr("Quantity")}>
                                                    <button
                                                        type="button"
                                                        onClick={() => updateQty(item.id, item.qty - 1)}
                                                        disabled={item.qty <= 1}
                                                        aria-label={tr("Decrease quantity")}
                                                    >
                                                        −
                                                    </button>
                                                    <span>{item.qty}</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => updateQty(item.id, item.qty + 1)}
                                                        aria-label={tr("Increase quantity")}
                                                    >
                                                        +
                                                    </button>
                                                </div>

                                                <div className="mp-price">{formatInr(lineTotal, lang)}</div>

                                                <button
                                                    type="button"
                                                    className="mp-btn-ghost mp-btn-sm mp-btn-danger"
                                                    onClick={() => removeItem(item.id)}
                                                    aria-label={`${tr("Remove")} ${item.name}`}
                                                >
                                                    <i className="fas fa-times"></i> {tr("Remove")}
                                                </button>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>

                            <div className="mp-inline-actions" style={{ marginTop: "1.25rem" }}>
                                <Link href="/services" className="mp-btn-ghost">
                                    <i className="fas fa-arrow-left"></i> {tr("Add More Services")}
                                </Link>
                                <Link href="/samagri" className="mp-btn-ghost">
                                    <i className="fas fa-plus"></i> {tr("Add Puja Samagri")}
                                </Link>
                            </div>
                        </section>

                        <aside style={{ minWidth: 0 }}>
                            <div className="mp-summary mp-summary-sticky">
                                <h2 className="mp-summary-title">
                                    <i className="fas fa-receipt"></i> {tr("Price Summary")}
                                </h2>

                                <form className="mp-form" onSubmit={handleApplyCoupon} style={{ gap: "0.55rem" }}>
                                    <label htmlFor="cart-coupon" className="mp-label">
                                        {tr("Have a coupon code?")}
                                    </label>
                                    <div className="cm-coupon-row">
                                        <input
                                            id="cart-coupon"
                                            className="mp-input"
                                            type="text"
                                            value={couponInput}
                                            onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                                            placeholder="SANATAN10"
                                            maxLength={32}
                                            autoComplete="off"
                                        />
                                        <button type="submit" className="mp-btn-ghost" disabled={couponLoading}>
                                            {couponLoading ? tr("Checking...") : tr("Apply")}
                                        </button>
                                    </div>
                                    <p className="mp-hint">
                                        {tr("Try")} <strong>SANATAN10</strong> {tr("or")} <strong>PUJA101</strong>
                                    </p>
                                </form>

                                {couponError && (
                                    <div className="mp-alert mp-alert-error" role="alert">
                                        <i className="fas fa-exclamation-circle"></i>
                                        <span>{couponError}</span>
                                    </div>
                                )}

                                {appliedCoupon && (
                                    <div className="mp-alert mp-alert-success" style={{ justifyContent: "space-between", alignItems: "center" }}>
                                        <span>
                                            <i className="fas fa-tag"></i>{" "}
                                            <strong>{appliedCoupon.code}</strong>: {appliedCoupon.message}
                                        </span>
                                        <button
                                            type="button"
                                            className="cm-coupon-remove"
                                            onClick={() => {
                                                setAppliedCoupon(null);
                                                setCouponError("");
                                            }}
                                            aria-label={tr("Remove coupon")}
                                        >
                                            ×
                                        </button>
                                    </div>
                                )}

                                <hr className="mp-divider" style={{ margin: "0.25rem 0" }} />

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
                                        <span>
                                            {tr("Delivery Charges")}
                                            {deliveryChargePaise === 0 ? ` (${tr("Free above ₹999")})` : ""}
                                        </span>
                                        <span style={deliveryChargePaise === 0 ? { color: "var(--success)", fontWeight: 700 } : undefined}>
                                            {deliveryChargePaise === 0 ? tr("Free") : formatInr(deliveryChargePaise, lang)}
                                        </span>
                                    </div>
                                )}
                                {discountPaise > 0 && (
                                    <div className="mp-summary-row" style={{ color: "var(--success)" }}>
                                        <span>{tr("Discount")} ({appliedCoupon?.code})</span>
                                        <span>− {formatInr(discountPaise, lang)}</span>
                                    </div>
                                )}
                                <div className="mp-summary-total">
                                    <span>{tr("Total Amount")}</span>
                                    <strong>{formatInr(totalPaise, lang)}</strong>
                                </div>

                                <Link href={checkoutHref} className="mp-btn mp-btn-block">
                                    {tr("Proceed to Checkout")} <i className="fas fa-arrow-right"></i>
                                </Link>

                                <p className="mp-summary-note">
                                    <i className="fas fa-shield-alt"></i>{" "}
                                    {tr("Final totals and coupon eligibility are verified on the server during checkout.")}
                                </p>
                            </div>
                        </aside>
                    </div>
                )}
            </main>

            <style>{`
                .cm-item-list {
                    display: flex;
                    flex-direction: column;
                    gap: 1rem;
                }
                .cm-item-card {
                    flex-direction: row !important;
                    justify-content: space-between;
                    align-items: flex-start;
                    gap: 1.25rem;
                    flex-wrap: wrap;
                }
                .cm-item-info {
                    flex: 1 1 240px;
                    min-width: 0;
                    display: flex;
                    flex-direction: column;
                    align-items: flex-start;
                    gap: 0.25rem;
                }
                .cm-item-controls {
                    display: flex;
                    flex-direction: column;
                    align-items: flex-end;
                    gap: 0.65rem;
                    min-width: 130px;
                }
                .cm-coupon-row {
                    display: flex;
                    gap: 0.5rem;
                }
                .cm-coupon-remove {
                    background: transparent;
                    border: none;
                    color: inherit;
                    font-size: 1.25rem;
                    cursor: pointer;
                    line-height: 1;
                    padding: 0 0.2rem;
                }
                @media (max-width: 720px) {
                    .cm-item-controls {
                        flex-direction: row;
                        align-items: center;
                        justify-content: space-between;
                        width: 100%;
                        padding-top: 0.75rem;
                        border-top: 1px solid var(--border);
                    }
                }
            `}</style>
        </div>
    );
}
