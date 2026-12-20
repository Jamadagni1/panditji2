"use client";

import { useState } from "react";
import Link from "@/components/LocalLink";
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
        <div className="mp-form" style={{ gap: "0.65rem" }}>
            <Link href={bookingHref} className="mp-btn mp-btn-block">
                <i className="fas fa-calendar-check" aria-hidden="true" />
                {isHi ? "अभी बुक करें" : "Book Now"}
            </Link>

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
