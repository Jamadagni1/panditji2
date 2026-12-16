"use client";
import { useLang } from "@/lib/lang";

/** Translated text for server components: <T>पूजा टूल्स</T>. */
export default function T({ children }: { children: string }) {
    return <>{useLang().tr(children)}</>;
}
