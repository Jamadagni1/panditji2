"use client";
import { useMemo, useState } from "react";
import { QA_DATA } from "@/lib/tools-data";

export default function QaPanel({ active }: { active: boolean }) {
    const [search, setSearch] = useState("");

    const items = useMemo(() => {
        const q = search.toLowerCase();
        return QA_DATA.filter((item) => item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q));
    }, [search]);

    return (
        <div className={`tool-panel${active ? " active" : ""}`}>
            <h2 className="tool-heading">6. आम सवाल, शास्त्र का सीधा जवाब (बिना डर के)</h2>
            <input
                type="search"
                className="tool-input"
                aria-label="सवाल खोजें"
                placeholder="सवाल खोजें (जैसे: मंदिर, खंडित मूर्ति, गोत्र)..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ marginBottom: "1.2rem" }}
            />
            <div className="qa-list">
                {items.length === 0 ? (
                    <p style={{ opacity: 0.7 }}>कोई मिलता-जुलता सवाल नहीं मिला।</p>
                ) : (
                    items.map((item) => (
                        <div key={item.q} className="qa-card">
                            <h4>
                                <i className="fas fa-lightbulb" style={{ color: "#FDCB6E" }}></i> {item.q}
                            </h4>
                            <p>{item.a}</p>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
