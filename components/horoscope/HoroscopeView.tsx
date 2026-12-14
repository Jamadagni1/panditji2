"use client";

import { useEffect, useState } from "react";
import { WHATSAPP_NUMBER } from "@/lib/utils";
import { formatHindiDate } from "@/lib/panchang-data";
import {
    QUARTERS_2027_NOTES,
    ZODIAC_DATA,
    ZODIAC_ORDER,
    ZodiacKey,
    ZodiacPeriod,
    getZodiacKeyByDate,
    splitQuarterNotes
} from "@/lib/horoscope-data";

type Mode = "today" | "2027";

const ACCENT = { color: "var(--accent, #ff6b35)" };
const GOLD = "#FDCB6E";
const MIN_YEAR = 1900;
const MAX_YEAR = 2100;

const PILLARS: { icon: string; title: string; key: keyof ZodiacPeriod }[] = [
    { icon: "fas fa-briefcase", title: "करियर एवं व्यवसाय", key: "career" },
    { icon: "fas fa-coins", title: "अर्थ एवं संपत्ति", key: "finance" },
    { icon: "fas fa-people-roof", title: "परिवार एवं संबंध", key: "family" },
    { icon: "fas fa-heart-pulse", title: "स्वास्थ्य एवं ऊर्जा", key: "health" }
];

const QUARTER_TOGGLE_STYLE = {
    width: "100%",
    background: "none",
    border: "none",
    color: "#4ade80",
    fontSize: "1.05rem",
    fontWeight: 700,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    cursor: "pointer",
    padding: 0,
    textAlign: "left" as const
};

const DOB_BUTTON_STYLE = {
    marginLeft: 8,
    padding: "4px 10px",
    borderRadius: 8,
    border: "none",
    background: GOLD,
    color: "#140d1f",
    fontWeight: 700,
    cursor: "pointer"
};

export default function HoroscopeView() {
    const [mode, setMode] = useState<Mode>("today");
    const [selectedSign, setSelectedSign] = useState<ZodiacKey | null>(null);
    const [dobSign, setDobSign] = useState<ZodiacKey | null>(null);
    const [quartersOpen, setQuartersOpen] = useState(false);
    const [today, setToday] = useState<Date | null>(null);
