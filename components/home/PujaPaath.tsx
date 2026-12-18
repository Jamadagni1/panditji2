"use client";
import { useLang } from "@/lib/lang";
import { useHomeContent } from "@/lib/site-config";

type Props = { onBook: (title: string) => void };

export default function PujaPaath({ onBook }: Props) {
    const { tr } = useLang();
    const { pujas } = useHomeContent();

    return (
        <section id="puja-paath" className="section">
            <div className="container">
                <div className="section-header">
                    <h2 className="section-title" id="puja_title">{tr("पूजा-पाठ, अनुष्ठान एवं पर्व")}</h2>
                    <p className="section-subtitle" id="puja_subtitle">{tr("गृह प्रवेश, हवन, जाप, कथा एवं पर्वों के लिए शास्त्रोक्त वैदिक सेवाएं।")}</p>
                </div>

                <div className="services-grid puja-grid">
                    {pujas.map((card, i) => (
                        <div className="service-card puja-card" key={card.name}>
                            <span className="puja-tag">{tr(card.tag)}</span>
                            <h3 className="s_name">{tr(card.name)}</h3>
                            <p className="s_desc">{tr(card.desc)}</p>
                            <button className="puja-book-btn" onClick={() => onBook(card.name)}>{tr("बुक करें")}</button>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
