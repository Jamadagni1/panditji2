"use client";
import type { PanditListItem } from "@/lib/pandit-booking-data";
import { useLang } from "@/lib/lang";

type Props = {
    pandit: PanditListItem;
    selected: boolean;
    onSelect: (pandit: PanditListItem) => void;
};

export default function PanditCard({ pandit, selected, onSelect }: Props) {
    const { tr } = useLang();
    const avatarIcon = pandit.avatar && pandit.avatar.trim() ? pandit.avatar : "fas fa-om";

    return (
        <article className={`pb-pandit-card${selected ? " is-selected" : ""}`}>
            <div className="pb-pandit-top">
                <div className="pb-pandit-avatar">
                    {pandit.photoUrl ? (
                        <img src={pandit.photoUrl} alt={tr(pandit.name)} loading="lazy" />
                    ) : (
                        <i className={avatarIcon} aria-hidden="true"></i>
                    )}
                </div>
                <div className="pb-pandit-head">
                    <h3 className="pb-pandit-name">{tr(pandit.name)}</h3>
                    <div className="pb-pandit-meta">
                        <span className="pb-pandit-rating">
                            <i className="fas fa-star" aria-hidden="true"></i> {pandit.rating}
                        </span>
                        {pandit.city && (
                            <span>
                                <i className="fas fa-location-dot" aria-hidden="true"></i> {tr(pandit.city)}
                            </span>
                        )}
                        {pandit.experienceYears != null && pandit.experienceYears > 0 && (
                            <span>
                                <i className="fas fa-award" aria-hidden="true"></i>{" "}
                                {tr("{years}+ yrs", { years: pandit.experienceYears })}
                            </span>
                        )}
                    </div>
                </div>
            </div>

            {pandit.bio && <p className="pb-pandit-bio">{tr(pandit.bio)}</p>}

            {pandit.languages.length > 0 && (
                <div className="pb-chip-row" aria-label={tr("Languages")}>
                    {pandit.languages.map((language) => (
                        <span key={language} className="pb-chip">
                            <i className="fas fa-language" aria-hidden="true"></i> {tr(language)}
                        </span>
                    ))}
                </div>
            )}

            {pandit.specialties.length > 0 && (
                <div className="pb-chip-row" aria-label={tr("Specialties")}>
                    {pandit.specialties.slice(0, 4).map((specialty) => (
                        <span key={specialty} className="pb-chip is-specialty">
                            {tr(specialty)}
                        </span>
                    ))}
                </div>
            )}

            <button
                type="button"
                className={`pb-card-cta${selected ? " is-selected" : ""}`}
                onClick={() => onSelect(pandit)}
                aria-pressed={selected}
            >
                <i className={selected ? "fas fa-circle-check" : "fas fa-praying-hands"} aria-hidden="true"></i>{" "}
                {selected ? tr("Selected Pandit") : tr("Select Pandit")}
            </button>
        </article>
    );
}
