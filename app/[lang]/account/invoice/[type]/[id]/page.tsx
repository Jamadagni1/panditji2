import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import PrintButton from "@/components/support/PrintButton";
import { isLang, withLang, type Lang } from "@/lib/i18n/config";
import { selectRows } from "@/lib/supabase";
import { currentUser } from "@/lib/user-session";
import "../../invoice.css";
import { storedTranslator } from "@/lib/i18n/stored";
import { biOf } from "@/lib/i18n/bi";
import { loadDictionary } from "@/lib/i18n/load";

export const metadata: Metadata = { title: "Invoice | Panditji Seva", robots: { index: false } };
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f-]{36}$/i;

type InvoiceItem = { name: string; subtitle?: string; pricePaise: number; qty: number };
type OrderRow = {
    id: string;
    created_at: string;
    status: string;
    payment_status: string;
    full_name: string;
    phone: string;
    address: string;
    city: string;
    pincode: string;
    items: InvoiceItem[];
    subtotal_paise: number;
    service_charge_paise: number;
    delivery_charge_paise: number;
    discount_paise: number;
    total_paise: number;
    coupon_code: string | null;
};
type BookingRow = {
    id: string;
    created_at: string;
    pooja_type: string;
    pooja_date: string | null;
    status: string;
    payment_status: string;
    amount_paise: number | null;
    address: string;
    city: string | null;
    devotee_name: string | null;
};
type PaymentRow = { gateway_payment_id: string | null; amount_paise: number; status: string; created_at: string };
type Line = { label: string; detail?: string; qty: number; amount: number };
type Total = { label: string; amount: number; grand?: boolean };


const formatRupees = (paise: number) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: paise % 100 === 0 ? 0 : 2
    }).format(paise / 100);

export default async function InvoicePage({ params }: { params: Promise<{ lang: string; type: string; id: string }> }) {
    const { lang: rawLang, type, id } = await params;
    if (!isLang(rawLang)) return null;
    const lang: Lang = rawLang;
    if (!UUID.test(id) || (type !== "order" && type !== "booking")) notFound();

    const user = await currentUser();
    if (!user) redirect(`${withLang(lang, "/login")}?next=${encodeURIComponent(`/account/invoice/${type}/${id}`)}`);

    const t = biOf(lang, await loadDictionary(lang));
    const stored = await storedTranslator(lang);
    const paymentLabel: Record<string, string> = lang === "hi"
        ? { unpaid: "भुगतान बाकी", paid: "भुगतान हो गया", refunded: "रिफंड हुआ" }
        : { unpaid: "Unpaid", paid: "Paid", refunded: "Refunded" };
    const when = new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });

    // Every lookup is scoped to the caller, so another customer's id gives the same 404.
    let lines: Line[];
    let totals: Total[];
    let heading: string;
    let billedTo: string[];
    let issued: string;
    let payStatus: string;
    let total: number;
    if (type === "order") {
        const rows = await selectRows<OrderRow>(
            "orders",
            `id=eq.${id}&user_id=eq.${user.id}&select=id,created_at,status,payment_status,full_name,phone,address,city,pincode,items,subtotal_paise,service_charge_paise,delivery_charge_paise,discount_paise,total_paise,coupon_code`
        );
        const order = rows[0];
        if (!order) notFound();
        const items = Array.isArray(order.items) ? order.items : [];
        lines = items.map((i) => ({ label: stored(i.name), detail: i.subtitle && stored(i.subtitle), qty: i.qty, amount: i.pricePaise * i.qty }));
        totals = [
            { label: t("उप-योग", "Subtotal"), amount: order.subtotal_paise },
            { label: t("सर्विस चार्ज", "Service charge"), amount: order.service_charge_paise },
            { label: t("डिलीवरी चार्ज", "Delivery charge"), amount: order.delivery_charge_paise },
            { label: t(`छूट${order.coupon_code ? ` (${order.coupon_code})` : ""}`, `Discount${order.coupon_code ? ` (${order.coupon_code})` : ""}`), amount: -order.discount_paise },
            { label: t("कुल राशि", "Total"), amount: order.total_paise, grand: true }
        ];
        heading = `${t("ऑर्डर", "Order")} #${order.id.slice(0, 8).toUpperCase()}`;
        billedTo = [order.full_name, order.phone, [order.address, order.city, order.pincode].filter(Boolean).join(", ")];
        issued = order.created_at;
        payStatus = order.payment_status;
        total = order.total_paise;
    } else {
        const rows = await selectRows<BookingRow>(
            "bookings",
            `id=eq.${id}&user_id=eq.${user.id}&select=id,created_at,pooja_type,pooja_date,status,payment_status,amount_paise,address,city,devotee_name`
        );
        const booking = rows[0];
        if (!booking) notFound();
        const amount = booking.amount_paise ?? 0;
        lines = [{ label: stored(booking.pooja_type), detail: booking.pooja_date ?? undefined, qty: 1, amount }];
        totals = [{ label: t("कुल राशि", "Total"), amount, grand: true }];
        heading = `${t("बुकिंग", "Booking")} #${booking.id.slice(0, 8).toUpperCase()}`;
        billedTo = [booking.devotee_name || user.name, user.phone, [booking.address, booking.city].filter(Boolean).join(", ")];
        issued = booking.created_at;
        payStatus = booking.payment_status;
        total = amount;
    }

    // Payment records are optional: before the payments migration this list is simply empty.
    let payments: PaymentRow[] = [];
    try {
        payments = await selectRows<PaymentRow>(
            "payments",
            `user_id=eq.${user.id}&target_type=eq.${type}&target_id=eq.${id}&order=created_at.desc&select=gateway_payment_id,amount_paise,status,created_at`
        );
    } catch (error) {
        console.error("payments unavailable for invoice", error);
    }
    const paidRecord = payments.find((p) => p.status === "paid");
    const issuedOn = when.format(new Date(issued));

    return (
        <main className="invoice-page">
            <div className="invoice-actions no-print">
                <Link href={withLang(lang, "/account")} className="link-btn">
                    {t("मेरे अकाउंट पर वापस", "Back to my account")}
                </Link>
                <PrintButton label={t("प्रिंट करें / PDF सेव करें", "Print / save as PDF")} />
            </div>
            <article className="invoice-sheet">
                <header className="invoice-head">
                    <div>
                        <h1>Panditji Seva</h1>
                        <p>{t("इनवॉइस / रसीद", "Invoice / Receipt")}</p>
                    </div>
                    <dl className="invoice-meta">
                        <dt>{t("नंबर", "Number")}</dt>
                        <dd>{heading}</dd>
                        <dt>{t("तारीख", "Date")}</dt>
                        <dd>{issuedOn}</dd>
                        <dt>{t("भुगतान", "Payment")}</dt>
                        <dd>{paymentLabel[payStatus] ?? payStatus}</dd>
                        {paidRecord?.gateway_payment_id && (
                            <>
                                <dt>{t("भुगतान ID", "Payment ID")}</dt>
                                <dd>{paidRecord.gateway_payment_id}</dd>
                            </>
                        )}
                    </dl>
                </header>

                <section className="invoice-section">
                    <h2>{t("ग्राहक", "Billed to")}</h2>
                    {billedTo.filter(Boolean).map((line) => (
                        <p key={line}>{line}</p>
                    ))}
                </section>

                <div className="invoice-table-wrap">
                <table className="invoice-table">
                    <thead>
                        <tr>
                            <th>{t("विवरण", "Description")}</th>
                            <th className="num">{t("मात्रा", "Qty")}</th>
                            <th className="num">{t("राशि", "Amount")}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {lines.map((line, index) => (
                            <tr key={`${line.label}-${index}`}>
                                <td>
                                    {line.label}
                                    {line.detail && <small> · {line.detail}</small>}
                                </td>
                                <td className="num">{line.qty}</td>
                                <td className="num">{formatRupees(line.amount)}</td>
                            </tr>
                        ))}
                    </tbody>
                    <tfoot>
                        {totals.map((row) => (
                            <tr key={row.label} className={row.grand ? "grand" : undefined}>
                                <td colSpan={2}>{row.label}</td>
                                <td className="num">{formatRupees(row.amount)}</td>
                            </tr>
                        ))}
                    </tfoot>
                </table>
                </div>

                {total > 0 && payStatus !== "paid" && (
                    <p className="invoice-foot">{t("यह राशि अभी भुगतान बाकी है।", "This amount is still to be paid.")}</p>
                )}
                <p className="invoice-foot">
                    {t(
                        "यह कंप्यूटर से बनी रसीद है और हस्ताक्षर की ज़रूरत नहीं है। किसी प्रश्न के लिए सहायता पृष्ठ पर संपर्क करें।",
                        "This is a computer-generated receipt and needs no signature. For questions, contact us from the support page."
                    )}
                </p>
            </article>
        </main>
    );
}
