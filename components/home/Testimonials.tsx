"use client";
import { useLang } from "@/lib/lang";
import type { HomeReview } from "./live-data";

/** Approved customer reviews only. Renders nothing when there are none, so no placeholder reviews are shown. */
export default function Testimonials({ reviews }: { reviews: HomeReview[] }) {
    const { tr } = useLang();
    if (reviews.length === 0) return null;

    return (
        <section id="testimonials" className="section">
            <div className="container">
                <div className="section-header">
                    <h2 className="section-title">{tr("श्रद्धालुओं के अनुभव")}</h2>
                    <p className="section-subtitle">{tr("विभिन्न शहरों के परिवारों ने अपने धार्मिक अनुष्ठानों के लिए पण्डितसेवा पर विश्वास किया।")}</p>
                </div>
                <div className="testimonials-grid">
                    {reviews.map((item) => (
                        <article className="testimonial-card" key={item.id}>
                            <div className="testimonial-stars" role="img" aria-label={tr("5 में से {rating} स्टार", { rating: item.rating })}>
                                {Array.from({ length: 5 }, (_, i) => (
                                    <i key={i} className={i < item.rating ? "fas fa-star" : "far fa-star"} aria-hidden="true"></i>
                                ))}
                            </div>
                            <p className="testimonial-quote">{item.body}</p>
                            <div className="testimonial-meta">
                                <strong>{item.name}</strong>
                                {item.city && <span>{item.city}</span>}
                            </div>
                        </article>
                    ))}
                </div>
            </div>
        </section>
    );
}
