"use client";
import type { TempleItem } from "@/lib/online-puja-data";
import { useLang } from "@/lib/lang";

type Props = {
    temple: TempleItem;
    packageCount: number;
    isActive: boolean;
    onSelect: (slug: string) => void;
};

export default function TempleCard({ temple, packageCount, isActive, onSelect }: Props) {
    const { tr } = useLang();

    return (
        <article className={`op-temple-card${isActive ? " is-active" : ""}`}>
            <div className="op-temple-media">
                {temple.photoUrl ? (
                    <img src={temple.photoUrl} alt={temple.name} loading="lazy" />
                ) : (
                    <div className="op-temple-icon" aria-hidden="true">
                        <i className={temple.icon || "fas fa-gopuram"}></i>
                    </div>
                )}
                <span className="op-temple-badge">
                    {packageCount} {tr(packageCount === 1 ? "Puja" : "Pujas")}
                </span>
            </div>

            <div className="op-temple-body">
                <div className="op-temple-loc">
                    <i className="fas fa-location-dot" aria-hidden="true"></i>
                    <span>
                        {temple.city}, {temple.state}
                    </span>
                </div>
                <h3>{temple.name}</h3>
                <div className="op-temple-deity">{temple.deity}</div>
                <p className="op-temple-desc">{temple.desc}</p>
                <button
                    type="button"
                    className="op-temple-btn"
                    onClick={() => onSelect(temple.slug)}
                    aria-pressed={isActive}
                >
                    <i className={isActive ? "fas fa-check-circle" : "fas fa-gopuram"} aria-hidden="true"></i>
                    <span>{tr(isActive ? "Viewing Pujas" : "View Pujas")}</span>
                </button>
            </div>
        </article>
    );
}
