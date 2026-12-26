"use client";

import { useState } from "react";
import Link from "@/components/LocalLink";
import ServiceBookingForm from "./ServiceBookingForm";
import { useCart } from "@/lib/cart";
import { useLang } from "@/lib/lang";

type Props = {
    id: string;
    slug: string;
    name: string;
    tag: string;
    pricePaise: number;
    bookingHref: string;
    kind?: "service" | "product" | "event" | "pilgrimage";
};

export default function ServiceDetailActions({
    id,
    slug,
    name,
    tag,
    pricePaise,
    bookingHref,
    kind = "service"
}: Props) {
    const { addItem, itemCount } = useCart();
    const { lang } = useLang();
    const isHi = lang === "hi";
    const [added, setAdded] = useState(false);
    const [booking, setBooking] = useState(false);
    // Vendor services have no category booking page: they are booked right here.
    const bookHere = bookingHref === `/services/${slug}`;

    const handleAdd = () => {
        addItem({
            id,
            kind,
            name,
            subtitle: tag,
            pricePaise,
            qty: 1,
            href: `/services/${slug}`
        });
        setAdded(true);
        window.setTimeout(() => setAdded(false), 2200);
    };

    return (
        <div className="mp-form mp-form-tight">
            {bookHere ? (
                booking ? (
                    <ServiceBookingForm serviceId={id} name={name} />
                ) : (
                    <button type="button" className="mp-btn mp-btn-block" onClick={() => setBooking(true)}>
                        <i className="fas fa-calendar-check" aria-hidden="true" />
                        {isHi ? "अभी बुक करें" : "Book Now"}
                    </button>
                )
            ) : (
                <Link href={bookingHref} className="mp-btn mp-btn-block">
                    <i className="fas fa-calendar-check" aria-hidden="true" />
                    {isHi ? "अभी बुक करें" : "Book Now"}
                </Link>
            )}

            <button
                type="button"
                onClick={handleAdd}
                className="mp-btn-ghost mp-btn-block"
            >
                <i className={added ? "fas fa-check" : "fas fa-cart-plus"} aria-hidden="true" />
                {added
                    ? isHi
                        ? "कार्ट में जोड़ा गया"
                        : "Added to Cart"
                    : isHi
                      ? "कार्ट में जोड़ें"
                      : "Add to Cart"}
            </button>

            {itemCount > 0 && (
                <Link href="/cart" className="mp-btn-ghost mp-btn-sm mp-btn-block">
                    <i className="fas fa-shopping-bag" aria-hidden="true" />
                    {isHi ? `कार्ट देखें (${itemCount})` : `View Cart (${itemCount})`}
                </Link>
            )}
        </div>
    );
}
