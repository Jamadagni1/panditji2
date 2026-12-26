"use client";
import { useState } from "react";
import { useLang } from "@/lib/lang";

export type Availability = { days: string[]; slots: string[]; offDates: string[] };

const DAYS: [string, string][] = [
    ["mon", "Mon"],
    ["tue", "Tue"],
    ["wed", "Wed"],
    ["thu", "Thu"],
    ["fri", "Fri"],
    ["sat", "Sat"],
    ["sun", "Sun"]
];
const SLOT_RE = /^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/;

const toggleItem = (list: string[], item: string): string[] =>
    list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

export default function VendorAvailability({ initial }: { initial: Availability }) {
    const { tr } = useLang();
    const [days, setDays] = useState<string[]>(initial.days);
    const [slots, setSlots] = useState<string[]>(initial.slots);
    const [offDates, setOffDates] = useState<string[]>(initial.offDates);
    const [slotStart, setSlotStart] = useState("09:00");
    const [slotEnd, setSlotEnd] = useState("11:00");
    const [offDate, setOffDate] = useState("");
    const [saving, setSaving] = useState(false);
    const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

    const addSlot = () => {
        const slot = `${slotStart}-${slotEnd}`;
        if (!SLOT_RE.test(slot) || slotStart >= slotEnd) {
            setMsg({ kind: "err", text: tr("The end time must be after the start time.") });
            return;
        }
        if (!slots.includes(slot)) setSlots([...slots, slot].sort());
    };

    const addOffDate = () => {
        if (!offDate) return;
        if (!offDates.includes(offDate)) setOffDates([...offDates, offDate].sort());
        setOffDate("");
    };

    const save = async () => {
        setSaving(true);
        setMsg(null);
        try {
            const res = await fetch("/api/vendors/me", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "update_availability", availability: { days, slots, offDates } })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                setMsg({ kind: "err", text: data?.error || tr("Could not save availability.") });
                return;
            }
            setMsg({ kind: "ok", text: tr("Availability saved.") });
        } catch {
            setMsg({ kind: "err", text: tr("Network error while saving availability.") });
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="mp-summary">
            <h4 className="mp-summary-title">{tr("Availability & Time Slots")}</h4>
            <p className="mp-hint">{tr("Choose the days you work, the time slots you offer, and any dates you are off.")}</p>

            <div className="mp-chips" role="group" aria-label={tr("Working days")}>
                {DAYS.map(([key, label]) => {
                    const active = days.includes(key);
                    return (
                        <button
                            key={key}
                            type="button"
                            aria-pressed={active}
                            className={`mp-chip-btn ${active ? "mp-chip-active" : ""}`}
                            onClick={() => setDays(toggleItem(days, key))}
                        >
                            {tr(label)}
                        </button>
                    );
                })}
            </div>

            <div className="mp-chips vd-chips-xs">
                {slots.map((slot) => (
                    <span key={slot} className="mp-badge mp-badge-gold">
                        {slot}{" "}
                        <button type="button" className="vd-chip-remove" aria-label={tr("Remove time slot")} onClick={() => setSlots(slots.filter((s) => s !== slot))}>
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

            <div className="mp-chips vd-chips-xs">
                {offDates.map((date) => (
                    <span key={date} className="mp-badge mp-badge-muted">
                        {tr("Off")}: {date}{" "}
                        <button type="button" className="vd-chip-remove" aria-label={tr("Remove off date")} onClick={() => setOffDates(offDates.filter((d) => d !== date))}>
                            ×
                        </button>
                    </span>
                ))}
            </div>
            <div className="mp-inline-actions">
                <input type="date" className="mp-input" aria-label={tr("Off date")} value={offDate} onChange={(e) => setOffDate(e.target.value)} />
                <button type="button" className="mp-btn-ghost mp-btn-sm" onClick={addOffDate} disabled={!offDate}>
                    <i className="fas fa-calendar-times" aria-hidden="true"></i> {tr("Add Off Date")}
                </button>
            </div>

            {msg && (
                <div className={`mp-alert ${msg.kind === "ok" ? "mp-alert-success" : "mp-alert-error"}`} role="status">
                    <span>{msg.text}</span>
                </div>
            )}
            <div className="mp-inline-actions">
                <button type="button" className="mp-btn" onClick={save} disabled={saving}>
                    <i className={saving ? "fas fa-spinner fa-spin" : "fas fa-save"} aria-hidden="true"></i>{" "}
                    {saving ? tr("Saving...") : tr("Save Availability")}
                </button>
            </div>
        </div>
    );
}
