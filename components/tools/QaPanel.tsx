"use client";
import { useMemo, useState } from "react";
import { useLang } from "@/lib/lang";
import { QA_DATA } from "@/lib/tools-data";

export default function QaPanel({ active }: { active: boolean }) {
    const { tr } = useLang();
    const [search, setSearch] = useState("");

    const items = useMemo(() => {
        const q = search.toLowerCase();
        // Matches the text on screen as well as the Hindi source.
        return QA_DATA.filter((item) =>
            [item.q, item.a, tr(item.q), tr(item.a)].some((text) => text.toLowerCase().includes(q))
        );
    }, [search, tr]);

    return (
        <div className={`tool-panel${active ? " active" : ""}`}>
            <h2 className="tool-heading">{tr("6. आम सवाल, शास्त्र का सीधा जवाब (बिना डर के)")}</h2>
            <input
                type="search"
                className="tool-input"
                aria-label={tr("सवाल खोजें")}
                placeholder={tr("सवाल खोजें (जैसे: मंदिर, खंडित मूर्ति, गोत्र)...")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ marginBottom: "1.2rem" }}
            />
            <div className="qa-list">
                {items.length === 0 ? (
                    <p style={{ color: "var(--muted)" }}>{tr("कोई मिलता-जुलता सवाल नहीं मिला।")}</p>
                ) : (
                    items.map((item) => (
                        <div key={item.q} className="qa-card">
                            <h4>
                                <i className="fas fa-lightbulb" style={{ color: "var(--gold)" }}></i> {tr(item.q)}
                            </h4>
                            <p>{tr(item.a)}</p>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
