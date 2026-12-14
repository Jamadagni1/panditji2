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

    useEffect(() => {
        setToday(new Date());
    }, []);

    const is2027 = mode === "2027";
    const z = selectedSign ? ZODIAC_DATA[selectedSign] : null;
    const period = z ? (is2027 ? z.y2027 : z.today) : null;
    const periodLabel = is2027 ? "वर्ष 2027 वार्षिक राशिफल" : "आज का दैनिक राशिफल";

    const showHoroscope = (key: ZodiacKey) => {
        setSelectedSign(key);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const onDobChange = (val: string) => {
        const [y, month, day] = val.split("-").map(Number);
        const valid =
            !!val &&
            y >= MIN_YEAR &&
            y <= MAX_YEAR &&
            new Date(y, month - 1, day).getDate() === day;
        setDobSign(valid ? getZodiacKeyByDate(month, day) : null);
    };

    const consultAstroWhatsApp = () => {
        if (!selectedSign || !z) return;
        const periodText = is2027 ? "2027 वार्षिक राशिफल" : "आज का राशिफल";
        const msg = `नमस्ते! मुझे *${z.name}* के लिए *${periodText}* और जन्मकुंडली परामर्श के बारे में जानकारी चाहिए।`;
        window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, "_blank");
    };

    const dob = dobSign ? ZODIAC_DATA[dobSign] : null;
    const quarterNotes = selectedSign ? QUARTERS_2027_NOTES[selectedSign] : "";

    return (
        <>
            <div className="section-header">
                <h1 className="section-title">
                    {is2027 ? (
                        <>
                            वर्ष <span style={ACCENT}>2027</span> वार्षिक राशिफल
                        </>
                    ) : (
                        <>
                            राशिफल एवं <span style={ACCENT}>2027 वार्षिक फल</span>
                        </>
                    )}
                </h1>
                <p className="section-subtitle">
                    {is2027
                        ? "सभी 12 राशियों के लिए वर्ष 2027 का करियर, अर्थ, परिवार, स्वास्थ्य और आध्यात्मिक मार्गदर्शन।"
                        : "अपनी राशि चुनें और देखें दैनिक मार्गदर्शन के साथ वर्ष 2027 का विस्तृत राशिफल।"}
                </p>
                <div className="horoscope-today-strip">
                    {today && (
                        <>
                            <i className="fas fa-calendar-check"></i> आज: {formatHindiDate(today)} &nbsp;|&nbsp;{" "}
                            <i className="fas fa-star"></i> विशेष: वर्ष 2027 वार्षिक राशिफल उपलब्ध
                        </>
                    )}
                </div>
