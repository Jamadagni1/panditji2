"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { WHATSAPP_NUMBER } from "@/lib/utils";
import {
    HINDI_DAYS,
    MUHURT_ACTIVITIES,
    MUHURT_GUIDES,
    MuhurtActivityKey,
    computePanchangData,
    formatHindiDate,
    formatISODate,
    getChoghadiyaRows
} from "@/lib/panchang-data";

type Tab = "overview" | "muhurt" | "choghadiya";

const TABS: { key: Tab; icon: string; label: string }[] = [
    { key: "overview", icon: "fas fa-sun", label: "दैनिक पंचांग" },
    { key: "muhurt", icon: "fas fa-gem", label: "कार्य अनुसार मुहूर्त" },
    { key: "choghadiya", icon: "fas fa-clock", label: "दिन का चौघड़िया" }
];

const MIN_YEAR = 1900;
const MAX_YEAR = 2100;
const GOLD_HEADING = { color: "var(--gold)", marginBottom: 14 };
const BOX_TEXT = { fontSize: "1.05rem", lineHeight: 2 };
const GREEN = "#4ade80";
const RED = "#f87171";
const YELLOW = "#FDCB6E";

type InfoRow = { label: string; value: string; color?: string };

function InfoRows({ rows }: { rows: InfoRow[] }) {
    return (
        <>
            {rows.map((row, i) => (
                <Fragment key={row.label}>
                    {i > 0 && <br />}
                    <span style={row.color ? { color: row.color } : undefined}>
                        <strong>{row.label}:</strong> {row.value}
                    </span>
                </Fragment>
            ))}
        </>
    );
}

function LiveClock() {
    const [clock, setClock] = useState("");

    useEffect(() => {
        const updateClock = () =>
            setClock(
                new Date().toLocaleTimeString("hi-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                    hour12: true
                })
            );
        updateClock();
        const id = window.setInterval(updateClock, 1000);
        return () => window.clearInterval(id);
    }, []);

    return clock ? (