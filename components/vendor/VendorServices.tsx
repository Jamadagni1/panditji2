"use client";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { useLang } from "@/lib/lang";
import VendorPhotoField from "@/components/vendor/VendorPhotoField";

type ApprovalStatus = "pending" | "approved" | "rejected";

type ServiceRecord = {
    id: string;
    name: string;
    tag: string;
    descr: string;
    duration: string;
    price: number;
    cities: string[];
    languages: string[];
    serviceType: "online" | "offline" | "both";
    includes: string[];
    excludes: string[];
    cancellationPolicy: string;
    photoUrl: string;
    timeSlots: string[];
    approvalStatus: ApprovalStatus;
    active: boolean;
};

type ServiceForm = {
    id: string | null;
    name: string;
    tag: string;
    descr: string;
    duration: string;
    price: string;
    cities: string;
    languages: string;
    serviceType: "online" | "offline" | "both";
    includes: string;
    excludes: string;
    cancellationPolicy: string;
    photoUrl: string;
    timeSlots: string[];
};

const SLOT_RE = /^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/;

const emptyForm = (): ServiceForm => ({
    id: null,
    name: "",
    tag: "",
    descr: "",
    duration: "",
    price: "",
    cities: "",
    languages: "",
    serviceType: "both",
    includes: "",
    excludes: "",
    cancellationPolicy: "",
    photoUrl: "",
    timeSlots: []
});

const formFromRecord = (s: ServiceRecord): ServiceForm => ({
    id: s.id,
    name: s.name,
    tag: s.tag,
    descr: s.descr,
    duration: s.duration,
    price: String(s.price),
    cities: s.cities.join(", "),
    languages: s.languages.join(", "),
    serviceType: s.serviceType,
    includes: s.includes.join("\n"),
    excludes: s.excludes.join("\n"),
    cancellationPolicy: s.cancellationPolicy,
    photoUrl: s.photoUrl,
    timeSlots: s.timeSlots
});

const splitCommas = (value: string): string[] =>
    value.split(",").map((item) => item.trim()).filter((item) => item.length > 0);

const splitLines = (value: string): string[] =>
    value.split("\n").map((item) => item.trim()).filter((item) => item.length > 0);

const STATUS_BADGE: Record<ApprovalStatus, { label: string; cls: string }> = {
    pending: { label: "Awaiting admin approval", cls: "mp-badge-warning" },
    approved: { label: "Live", cls: "mp-badge-success" },
    rejected: { label: "Rejected by admin", cls: "mp-badge-danger" }
};

export default function VendorServices({ vendorStatus }: { vendorStatus: string }) {
    const { tr } = useLang();
    const canManage = vendorStatus === "approved";

    const [services, setServices] = useState<ServiceRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [form, setForm] = useState<ServiceForm | null>(null);
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState("");
    const [slotStart, setSlotStart] = useState("09:00");
    const [slotEnd, setSlotEnd] = useState("11:00");
    const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
    const [busyId, setBusyId] = useState<string | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        setLoadError("");
        try {
            const res = await fetch("/api/vendors/services", { cache: "no-store" });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                setLoadError(data?.error || tr("Could not load your services."));
                return;
            }
            setServices(Array.isArray(data.services) ? (data.services as ServiceRecord[]) : []);
        } catch {
            setLoadError(tr("Network error while loading your services."));
        } finally {
            setLoading(false);
        }
    }, [tr]);

    useEffect(() => {
        load();
    }, [load]);

    const updateForm = (patch: Partial<ServiceForm>) => setForm((prev) => (prev ? { ...prev, ...patch } : prev));

    const addSlot = () => {
        if (!form) return;
        const slot = `${slotStart}-${slotEnd}`;
        if (!SLOT_RE.test(slot) || slotStart >= slotEnd) {
            setFormError(tr("The end time must be after the start time."));
            return;
        }
        if (!form.timeSlots.includes(slot)) updateForm({ timeSlots: [...form.timeSlots, slot].sort() });
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!form) return;
        setFormError("");
        const name = form.name.trim();
        const price = Number(form.price);
        if (!name) {
            setFormError(tr("Service name is required."));
            return;
        }
        if (form.price.trim() === "" || !Number.isFinite(price) || price < 0 || price > 100000) {
            setFormError(tr("Price must be between 0 and 1,00,000 rupees."));
            return;
        }

        const payload = {
            name,
            tag: form.tag.trim(),
            descr: form.descr.trim(),
            duration: form.duration.trim(),
            price,
            cities: splitCommas(form.cities),
            languages: splitCommas(form.languages),
            serviceType: form.serviceType,
            includes: splitLines(form.includes),
            excludes: splitLines(form.excludes),
            cancellationPolicy: form.cancellationPolicy.trim(),
            photoUrl: form.photoUrl,
            timeSlots: form.timeSlots
        };

        setSaving(true);
        try {
            const res = await fetch("/api/vendors/services", {
                method: form.id ? "PATCH" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(form.id ? { ...payload, id: form.id } : payload)
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                setFormError(data?.error || tr("Could not save the service."));
                return;
            }
            setNotice({
                kind: "ok",
                text: form.id
                    ? tr("Service updated. It is back with admin for approval.")
                    : tr("Service submitted. It goes live after admin approval.")
            });
            setForm(null);
            await load();
        } catch {
            setFormError(tr("Network error while saving the service."));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm(tr("Delete this service? This cannot be undone."))) return;
        setBusyId(id);
        setNotice(null);
        try {
            const res = await fetch(`/api/vendors/services?id=${encodeURIComponent(id)}`, { method: "DELETE" });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                setNotice({ kind: "err", text: data?.error || tr("Could not delete the service.") });
                return;
            }
            setNotice({ kind: "ok", text: tr("Service deleted.") });
            await load();
        } catch {
            setNotice({ kind: "err", text: tr("Network error while deleting the service.") });
        } finally {
            setBusyId(null);
        }
    };

    return (
        <section className="mp-card mp-card-lg">
            <div className="mp-card-head vd-card-head">
                <div>
                    <h3 className="mp-card-title vd-title-sm">{tr("Your Services & Prices")}</h3>
                    <p className="mp-hint">
                        {tr("Each service is reviewed by admin before it is listed. Editing a live service sends it back for approval.")}
                    </p>
                </div>
                {!form && (
                    <button
                        type="button"
                        className="mp-btn mp-btn-sm"
                        disabled={!canManage}
                        onClick={() => {
                            setFormError("");
                            setForm(emptyForm());
                        }}
                    >
                        <i className="fas fa-plus" aria-hidden="true"></i> {tr("Add Service")}
                    </button>
                )}
            </div>

            {!canManage && (
                <div className="mp-alert mp-alert-warning" role="status">
                    <i className="fas fa-clock" aria-hidden="true"></i>
                    <span>{tr("Services can be added once your partner profile is approved by admin.")}</span>
                </div>
            )}

            {notice && (
                <div className={`mp-alert ${notice.kind === "ok" ? "mp-alert-success" : "mp-alert-error"}`} role="status">
                    <span>{notice.text}</span>
                </div>
            )}

            {form && (
                <form className="mp-form" onSubmit={handleSubmit}>
                    <h4 className="mp-summary-title">{form.id ? tr("Edit Service") : tr("New Service")}</h4>
                    <div className="mp-form-grid">
                        <div className="mp-field">
                            <label className="mp-label" htmlFor="svc-name">{tr("Service Name")} *</label>
                            <input id="svc-name" className="mp-input" value={form.name} maxLength={150} onChange={(e) => updateForm({ name: e.target.value })} required />
                        </div>
                        <div className="mp-field">
                            <label className="mp-label" htmlFor="svc-tag">{tr("Tag / Short Label")}</label>
                            <input id="svc-tag" className="mp-input" value={form.tag} maxLength={60} onChange={(e) => updateForm({ tag: e.target.value })} />
                        </div>
                        <div className="mp-field">
                            <label className="mp-label" htmlFor="svc-price">{tr("Price (₹)")} *</label>
                            <input id="svc-price" className="mp-input" type="number" min={0} max={100000} value={form.price} onChange={(e) => updateForm({ price: e.target.value })} required />
                        </div>
                        <div className="mp-field">
                            <label className="mp-label" htmlFor="svc-duration">{tr("Duration")}</label>
                            <input id="svc-duration" className="mp-input" value={form.duration} maxLength={100} placeholder={tr("e.g. 2 hours")} onChange={(e) => updateForm({ duration: e.target.value })} />
                        </div>
                        <div className="mp-field">
                            <label className="mp-label" htmlFor="svc-type">{tr("Mode")}</label>
                            <select id="svc-type" className="mp-input" value={form.serviceType} onChange={(e) => updateForm({ serviceType: e.target.value as ServiceForm["serviceType"] })}>
                                <option value="offline">{tr("Offline (at venue)")}</option>
                                <option value="online">{tr("Online")}</option>
                                <option value="both">{tr("Online & Offline")}</option>
                            </select>
                        </div>
                        <div className="mp-field">
                            <label className="mp-label" htmlFor="svc-cities">{tr("Cities (comma separated)")}</label>
                            <input id="svc-cities" className="mp-input" value={form.cities} onChange={(e) => updateForm({ cities: e.target.value })} />
                        </div>
                        <div className="mp-field">
                            <label className="mp-label" htmlFor="svc-langs">{tr("Languages (comma separated)")}</label>
                            <input id="svc-langs" className="mp-input" value={form.languages} onChange={(e) => updateForm({ languages: e.target.value })} />
                        </div>
                        <div className="mp-field mp-field-full">
                            <label className="mp-label" htmlFor="svc-descr">{tr("Description")}</label>
                            <textarea id="svc-descr" className="mp-textarea" rows={3} maxLength={2000} value={form.descr} onChange={(e) => updateForm({ descr: e.target.value })} />
                        </div>
                        <div className="mp-field">
                            <label className="mp-label" htmlFor="svc-includes">{tr("What is included (one per line)")}</label>
                            <textarea id="svc-includes" className="mp-textarea" rows={4} value={form.includes} onChange={(e) => updateForm({ includes: e.target.value })} />
                        </div>
                        <div className="mp-field">
                            <label className="mp-label" htmlFor="svc-excludes">{tr("What is not included (one per line)")}</label>
                            <textarea id="svc-excludes" className="mp-textarea" rows={4} value={form.excludes} onChange={(e) => updateForm({ excludes: e.target.value })} />
                        </div>
                        <div className="mp-field mp-field-full">
                            <label className="mp-label" htmlFor="svc-cancel">{tr("Cancellation Policy")}</label>
                            <textarea id="svc-cancel" className="mp-textarea" rows={2} maxLength={1000} value={form.cancellationPolicy} onChange={(e) => updateForm({ cancellationPolicy: e.target.value })} />
                        </div>
                        <div className="mp-field mp-field-full">
                            <span className="mp-label">{tr("Available Time Slots")}</span>
                            <div className="mp-chips vd-chips-xs">
                                {form.timeSlots.map((slot) => (
                                    <span key={slot} className="mp-badge mp-badge-gold">
                                        {slot}{" "}
                                        <button type="button" className="vd-chip-remove" aria-label={tr("Remove time slot")} onClick={() => updateForm({ timeSlots: form.timeSlots.filter((s) => s !== slot) })}>
                                            ×
                                        </button>
                                    </span>
                                ))}
                            </div>
                            <div className="mp-inline-actions">
                                <input type="time" className="mp-input" aria-label={tr("Slot start")} value={slotStart} onChange={(e) => setSlotStart(e.target.value)} />
                                <input type="time" className="mp-input" aria-label={tr("Slot end")} value={slotEnd} onChange={(e) => setSlotEnd(e.target.value)} />
                                <button type="button" className="mp-btn-ghost mp-btn-sm" onClick={addSlot}>
                                    <i className="fas fa-plus" aria-hidden="true"></i> {tr("Add Time Slot")}
                                </button>
                            </div>
                        </div>
                        <div className="mp-field mp-field-full">
                            <VendorPhotoField
                                label={tr("Service Photo")}
                                value={form.photoUrl}
                                onChange={(url) => updateForm({ photoUrl: url })}
                                hint="JPEG, PNG or WebP, up to 3 MB."
                            />
                        </div>
                    </div>

                    {formError && (
                        <div className="mp-alert mp-alert-error" role="alert">
                            <i className="fas fa-exclamation-triangle" aria-hidden="true"></i>
                            <span>{formError}</span>
                        </div>
                    )}

                    <div className="mp-inline-actions">
                        <button type="submit" className="mp-btn" disabled={saving}>
                            <i className={saving ? "fas fa-spinner fa-spin" : "fas fa-save"} aria-hidden="true"></i>{" "}
                            {saving ? tr("Saving...") : form.id ? tr("Save & Resubmit") : tr("Submit for Approval")}
                        </button>
                        <button type="button" className="mp-btn-ghost" onClick={() => setForm(null)} disabled={saving}>
                            {tr("Cancel")}
                        </button>
                    </div>
                </form>
            )}

            {loading ? (
                <div className="mp-empty">
                    <i className="fas fa-spinner fa-spin" aria-hidden="true"></i>
                    <p>{tr("Loading your services...")}</p>
                </div>
            ) : loadError ? (
                <div className="mp-alert mp-alert-error" role="alert">
                    <span>{loadError}</span>
                </div>
            ) : services.length === 0 ? (
                <div className="mp-empty">
                    <i className="fas fa-concierge-bell" aria-hidden="true"></i>
                    <p>{tr("No services yet. Add your first pooja, consultation or product to get listed.")}</p>
                </div>
            ) : (
                <div className="vd-stack">
                    {services.map((s) => {
                        const badge = STATUS_BADGE[s.approvalStatus] ?? STATUS_BADGE.pending;
                        return (
                            <article key={s.id} className="mp-summary">
                                <div className="mp-card-head vd-card-head">
                                    <div>
                                        <div className="mp-chips vd-chips-xs">
                                            <span className={`mp-badge ${badge.cls}`}>{tr(badge.label)}</span>
                                            {s.active && <span className="mp-badge mp-badge-success">{tr("Listed")}</span>}
                                        </div>
                                        <h4 className="mp-card-title">{s.name}</h4>
                                    </div>
                                    <div className="mp-price">₹{s.price}</div>
                                </div>
                                <div className="mp-card-meta">
                                    {s.duration && <span><i className="fas fa-clock" aria-hidden="true"></i> {s.duration}</span>}
                                    {s.cities.length > 0 && <span><i className="fas fa-map-marker-alt" aria-hidden="true"></i> {s.cities.join(", ")}</span>}
                                    {s.timeSlots.length > 0 && <span><i className="fas fa-clock" aria-hidden="true"></i> {s.timeSlots.join(", ")}</span>}
                                </div>
                                <div className="mp-inline-actions">
                                    <button
                                        type="button"
                                        className="mp-btn-ghost mp-btn-sm"
                                        disabled={!canManage || busyId === s.id}
                                        onClick={() => {
                                            setFormError("");
                                            setForm(formFromRecord(s));
                                        }}
                                    >
                                        <i className="fas fa-edit" aria-hidden="true"></i> {tr("Edit")}
                                    </button>
                                    <button
                                        type="button"
                                        className="mp-btn-danger mp-btn-sm"
                                        disabled={busyId === s.id}
                                        onClick={() => handleDelete(s.id)}
                                    >
                                        <i className="fas fa-trash" aria-hidden="true"></i> {tr("Delete")}
                                    </button>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}
        </section>
    );
}
