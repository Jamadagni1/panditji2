"use client";
import Link from "@/components/LocalLink";
import { useLang } from "@/lib/lang";

const EXPLORE_ITEMS = [
    { href: "/pandit-booking", icon: "fas fa-om", title: "पंडित बुकिंग", sub: "घर पर वैदिक पूजा" },
    { href: "/online-puja", icon: "fas fa-video", title: "ऑनलाइन पूजा", sub: "मंदिर व लाइव संकल्प" },
    { href: "/panchang", icon: "fas fa-calendar-day", title: "दैनिक पंचांग", sub: "तिथि, नक्षत्र व मुहूर्त" },
    { href: "/horoscope", icon: "fas fa-moon", title: "राशिफल", sub: "दैनिक व वार्षिक" },
    { href: "/samagri", icon: "fas fa-box-open", title: "पूजा सामग्री", sub: "शुद्ध वैदिक किट" },
    { href: "/kundli-matching", icon: "fas fa-heart", title: "कुंडली मिलान", sub: "अष्टकूट विवाह विश्लेषण" },
];

export default function ExploreStrip() {
    const { tr } = useLang();

    return (
        <section className="explore-strip" aria-label={tr("मुख्य सेवाएं")}>
            <div className="container">
                <div className="explore-grid">
                    {EXPLORE_ITEMS.map((item) => (
                        <Link href={item.href} className="explore-card" key={item.href}>
                            <span className="explore-icon" aria-hidden="true">
                                <i className={item.icon}></i>
                            </span>
                            <strong>{tr(item.title)}</strong>
                            <small>{tr(item.sub)}</small>
                        </Link>
                    ))}
                </div>
            </div>
        </section>
    );
}
