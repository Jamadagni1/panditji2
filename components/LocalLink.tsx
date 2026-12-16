"use client";
import Link from "next/link";
import { ComponentProps } from "react";
import { useLang } from "@/lib/lang";
import { withLang } from "@/lib/i18n/config";

/** next/link that keeps internal links inside the current language. */
export default function LocalLink({ href, ...props }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
    const { lang } = useLang();
    return <Link href={href.startsWith("/") ? withLang(lang, href) : href} {...props} />;
}
