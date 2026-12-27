"use client";
import { useEffect, useState } from "react";
import Link from "@/components/LocalLink";
import { useLang } from "@/lib/lang";
import { authCopy } from "@/lib/auth-copy";

/** Navbar item: "Login" when logged out, "My account" when logged in. */
export default function AuthLink() {
    const { lang, tr } = useLang();
    const [loggedIn, setLoggedIn] = useState<boolean | null>(null);

    useEffect(() => {
        fetch("/api/auth/me")
            .then((r) => r.json())
            .then((d) => setLoggedIn(Boolean(d.user)))
            .catch(() => setLoggedIn(false));
    }, []);

    const c = authCopy(lang, tr);
    return (
        <li>
            <Link className="nav-link" href={loggedIn ? "/account" : "/login"}>
                {loggedIn ? c.account : c.login}
            </Link>
        </li>
    );
}
