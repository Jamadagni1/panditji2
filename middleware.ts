import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_LANG, LANG_COOKIE, isLang } from "@/lib/i18n/config";

/** Sends unprefixed URLs to /<lang>/..: saved cookie first, then the browser language. */
export function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;
    if (isLang(pathname.split("/")[1])) return NextResponse.next();

    const saved = request.cookies.get(LANG_COOKIE)?.value;
    const browser = (request.headers.get("accept-language") ?? "")
        .split(",")
        .map((part) => part.split(";")[0].trim().slice(0, 2).toLowerCase())
        .find(isLang);

    const url = request.nextUrl.clone();
    url.pathname = `/${isLang(saved) ? saved : browser ?? DEFAULT_LANG}${pathname === "/" ? "" : pathname}`;
    return NextResponse.redirect(url);
}

export const config = { matcher: ["/((?!api|admin|_next|.*\\..*).*)"] };
