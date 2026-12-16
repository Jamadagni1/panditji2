import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_LANG, LANG_COOKIE, isLang } from "@/lib/i18n/config";
import { ACCESS_COOKIE, AuthError, REFRESH_COOKIE, refreshSession, sessionCookies } from "@/lib/gotrue";

/** The access cookie expires with the JWT. When only the refresh cookie is left, trade it for a new session. */
async function withFreshSession(request: NextRequest) {
    const refresh = request.cookies.get(REFRESH_COOKIE)?.value;
    if (!refresh || request.cookies.get(ACCESS_COOKIE)) return NextResponse.next();

    try {
        const cookies = sessionCookies(await refreshSession(refresh));
        // Setting them on the request too lets this same render see the new session.
        for (const [name, value] of cookies) request.cookies.set(name, value);
        const response = NextResponse.next({ request });
        for (const [name, value, options] of cookies) response.cookies.set(name, value, options);
        return response;
    } catch (error) {
        if (!(error instanceof AuthError)) {
            console.error("session refresh failed", error);
            return NextResponse.next();
        }
        const response = NextResponse.next();
        response.cookies.delete(REFRESH_COOKIE);
        return response;
    }
}

/** Sends unprefixed URLs to /<lang>/..: saved cookie first, then the browser language. */
export function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;
    if (isLang(pathname.split("/")[1])) return withFreshSession(request);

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
