type Option = { id: string; name: string };

export type ListingFormRow = {
    id: string;
    pandit_id: string;
    kind: "pandit_puja" | "online_puja";
    title: string;
    category?: string | null;
    descr: string;
    city: string;
    temple_slug: string;
    duration: string;
    price_paise: number;
    languages: string[] | null;
    samagri_included: boolean;
    prasad_available: boolean;
    prasad_fee_paise: number;
    includes: string[] | null;
    excludes: string[] | null;
    cancellation_policy: string;
    sort_order?: number;
    active: boolean;
};

type Props = {
    action: (formData: FormData) => void | Promise<void>;
    pandits: Option[];
    listing?: ListingFormRow;
    submitLabel: string;
};

const CATEGORIES = ["Home & Vastu", "Vivah Sanskar", "Shiva Ritual", "Katha & Vrat", "Dosha Nivaran", "Havan & Yagya", "Navgraha Shanti", "Ganesh Puja"];

const rupees = (paise: number) => String(paise / 100);
const fieldStyle = { display: "grid", gap: 4, fontSize: 13 } as const;

export default function ListingFormFields({ action, pandits, listing, submitLabel }: Props) {
    const listId = `cat-${listing?.id ?? "new"}`;
    return (
        <form action={action} style={{ display: "grid", gap: 10, marginTop: 10 }}>
            {listing && <input type="hidden" name="id" value={listing.id} />}
            <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
                <label style={fieldStyle}>
                    Pandit
                    <select name="pandit_id" required defaultValue={listing?.pandit_id ?? ""}>
                        <option value="" disabled>Choose a pandit</option>
                        {pandits.map((p) => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                    </select>
                </label>
                <label style={fieldStyle}>
                    Service type
                    <select name="kind" defaultValue={listing?.kind ?? "pandit_puja"}>
                        <option value="pandit_puja">Pandit Puja (home / venue)</option>
                        <option value="online_puja">Online Puja / Temple Sankalp</option>
                    </select>
                </label>
                <label style={fieldStyle}>
                    Title
                    <input name="title" required minLength={2} maxLength={200} defaultValue={listing?.title ?? ""} />
                </label>
                <label style={fieldStyle}>
                    Category tag
                    <input name="category" list={listId} maxLength={60} defaultValue={listing?.category ?? ""} />
                    <datalist id={listId}>
                        {CATEGORIES.map((c) => (
                            <option key={c} value={c} />
                        ))}
                    </datalist>
                </label>
                <label style={fieldStyle}>
                    City
                    <input name="city" maxLength={100} defaultValue={listing?.city ?? ""} />
                </label>
                <label style={fieldStyle}>
                    Temple slug (online puja only)
                    <input name="temple_slug" maxLength={80} defaultValue={listing?.temple_slug ?? ""} />
                </label>
                <label style={fieldStyle}>
                    Duration
                    <input name="duration" maxLength={100} placeholder="e.g. 3 - 4 hours" defaultValue={listing?.duration ?? ""} />
                </label>
                <label style={fieldStyle}>
                    Price (₹)
                    <input name="price_rupees" type="number" min={0} step="any" required defaultValue={rupees(listing?.price_paise ?? 0)} />
                </label>
                <label style={fieldStyle}>
                    Languages (comma separated)
                    <input name="languages" defaultValue={(listing?.languages ?? []).join(", ")} />
                </label>
                <label style={fieldStyle}>
                    Sort order (lower shows first)
                    <input name="sort_order" type="number" min={0} max={100000} defaultValue={listing?.sort_order ?? 0} />
                </label>
            </div>
            <label style={fieldStyle}>
                Description
                <textarea name="descr" rows={3} maxLength={2000} defaultValue={listing?.descr ?? ""} />
            </label>
            <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))" }}>
                <label style={fieldStyle}>
                    Included (one per line)
                    <textarea name="includes" rows={4} defaultValue={(listing?.includes ?? []).join("\n")} />
                </label>
                <label style={fieldStyle}>
                    Not included (one per line)
                    <textarea name="excludes" rows={4} defaultValue={(listing?.excludes ?? []).join("\n")} />
                </label>
            </div>
            <label style={fieldStyle}>
                Cancellation policy
                <textarea name="cancellation_policy" rows={2} maxLength={1000} defaultValue={listing?.cancellation_policy ?? ""} />
            </label>
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center" }}>
                <label><input type="checkbox" name="samagri_included" defaultChecked={listing?.samagri_included ?? false} /> Samagri included</label>
                <label><input type="checkbox" name="prasad_available" defaultChecked={listing?.prasad_available ?? false} /> Prasad available</label>
                <label style={fieldStyle}>
                    Prasad fee (₹)
                    <input name="prasad_fee_rupees" type="number" min={0} step="any" defaultValue={rupees(listing?.prasad_fee_paise ?? 0)} />
                </label>
                <label><input type="checkbox" name="publish" defaultChecked={listing ? listing.active : true} /> Publish live</label>
            </div>
            <div>
                <button type="submit">{submitLabel}</button>
            </div>
        </form>
    );
}
