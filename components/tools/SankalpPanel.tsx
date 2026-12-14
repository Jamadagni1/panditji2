"use client";
import { ChangeEvent, ReactNode, useRef, useState } from "react";
import {
    EMPTY_SANKALP,
    SANKALP_FIELDS,
    SankalpKey,
    SankalpValues,
    whatsappShareLink
} from "@/lib/tools-data";

const BLANK = "________";

/** Value wrapped in <strong> when filled, otherwise the blank line. */
function filled(value: string): ReactNode {
    return value ? <strong>{value}</strong> : BLANK;
}

export default function SankalpPanel({ active }: { active: boolean }) {
    const [values, setValues] = useState<SankalpValues>(EMPTY_SANKALP);
    /** Snapshot of the trimmed values at the time the card was generated. */
    const [card, setCard] = useState<SankalpValues | null>(null);
    const cardTextRef = useRef<HTMLDivElement>(null);

    const setField =
        (key: SankalpKey) =>
        (e: ChangeEvent<HTMLInputElement>) =>
            setValues((prev) => ({ ...prev, [key]: e.target.value }));

    const generate = () => {
        const snapshot = Object.fromEntries(
            Object.entries(values).map(([k, v]) => [k, v.trim()])
        ) as SankalpValues;
        setCard(snapshot);
    };

    const clearAll = () => {
        setValues(EMPTY_SANKALP);
        setCard(null);
    };

    const plainText = (): string => cardTextRef.current?.innerText.trim() ?? "";

    /** Selects the card text so the user can copy it manually when the Clipboard API is unavailable. */
    const selectCardText = () => {
        const node = cardTextRef.current;
        if (!node) return;
        const range = document.createRange();
        range.selectNodeContents(node);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
    };

    const copyText = async () => {
        const text = plainText();
        if (!text) return;
        try {
            if (!navigator.clipboard?.writeText) throw new Error("clipboard unavailable");
            await navigator.clipboard.writeText(text);
            alert("संकल्प पाठ कॉपी हो गया है।");
        } catch {
            selectCardText();
            alert("कॉपी नहीं हो सका। पाठ चुन लिया गया है, कृपया स्वयं कॉपी करें।");
        }
    };

    const shareWhatsApp = () => {
        const text = plainText();