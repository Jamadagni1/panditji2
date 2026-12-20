"use client";
import { useLang } from "@/lib/lang";

const TESTIMONIALS = [
    {
        rating: 5,
        quote: "नए घर के प्रवेश पूजन के लिए पंडित जी समय से पहले पहुँचे और पूरी विधि शांत ढंग से समझाई। सामग्री सूची भी दो दिन पहले मिल गई थी, इसलिए परिवार को कोई भागदौड़ नहीं करनी पड़ी।",
        name: "राजेश एवं सुनीता शर्मा",
        detail: "हैदराबाद · गृह प्रवेश",
    },
    {
        rating: 5,
        quote: "माता-पिता के साथ घर पर कथा करानी थी। बुकिंग के बाद टीम ने मुहूर्त और व्यवस्था पर स्पष्ट बात की। उच्चारण शुद्ध था और संपूर्ण पाठ बिना जल्दबाजी के सम्पन्न हुआ।",
        name: "आनंद तिवारी",
        detail: "जयपुर · सत्यनारायण कथा",
    },
    {
        rating: 5,
        quote: "परिवार के कुछ सदस्य बाहर थे, इसलिए हमने ऑनलाइन संकल्प का विकल्प चुना। लाइव जुड़ने की जानकारी समय पर मिली और अंत में पूजा का प्रसाद घर पर प्राप्त हुआ।",
        name: "मीरा कुलकर्णी",
        detail: "पुणे · महामृत्युंजय जाप",
    },
];

export default function Testimonials() {
    const { tr } = useLang();

    return (
        <section id="testimonials" className="section">
            <div className="container">
                <div className="section-header">
                    <h2 className="section-title">{tr("श्रद्धालुओं के अनुभव")}</h2>
                    <p className="section-subtitle">{tr("विभिन्न शहरों के परिवारों ने अपने धार्मिक अनुष्ठानों के लिए पण्डितसेवा पर विश्वास किया।")}</p>
                </div>
                <div className="testimonials-grid">
                    {TESTIMONIALS.map((item) => (
                        <article className="testimonial-card" key={item.name}>
                            <div
                                className="testimonial-stars"
                                role="img"
                                aria-label={tr("5 में से {rating} स्टार", { rating: item.rating })}
                            >
                                {Array.from({ length: 5 }, (_, i) => (
                                    <i
                                        key={i}
                                        className={i < item.rating ? "fas fa-star" : "far fa-star"}
                                        aria-hidden="true"
                                    ></i>
                                ))}
                            </div>
                            <p className="testimonial-quote">{tr(item.quote)}</p>
                            <div className="testimonial-meta">
                                <strong>{tr(item.name)}</strong>
                                <span>{tr(item.detail)}</span>
                            </div>
                        </article>
                    ))}
                </div>
            </div>
        </section>
    );
}
