"use server";

import { redirect } from "next/navigation";
import { AuthError, Session, signUp } from "@/lib/gotrue";
import { currentUser, startSession, type CurrentUser } from "@/lib/user-session";
import { deleteRow, insertRow, insertRowReturning, selectRows } from "@/lib/supabase";
import { parsePandit } from "@/lib/pandit-registration";
import { photoError, savePanditPhoto } from "@/lib/pandit-photo";
import { DEFAULT_LANG, isLang, withLang } from "@/lib/i18n/config";

export type PanditRegisterState = {
    error?: string | null;
    /** Name of the field at fault, so the form can focus it. */
    field?: string | null;
    /** True once the visitor is logged in, so the form drops its login fields. */
    accountCreated?: boolean;
    notice?: string | null;
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Status and table only. Supabase error bodies can echo the submitted row (bank and ID values), so they are never logged. */
function safeError(error: unknown): string {
    const message = error instanceof Error ? error.message : String(error);
    return message.match(/supabase \w+ [^\s:]+ \d{3}/)?.[0] ?? "unknown error";
}

export async function registerPandit(formData: FormData): Promise<PanditRegisterState> {
    const rawLang = String(formData.get("lang") ?? "");
    const lang = isLang(rawLang) ? rawLang : DEFAULT_LANG;

    let user: CurrentUser | null;
    let hasProfile = false;
    try {
        user = await currentUser();
        if (user) {
            const rows = await selectRows<{ id: string }>(
                "pandits",
                `select=id&user_id=eq.${encodeURIComponent(user.id)}&limit=1`
            );
            hasProfile = rows.length > 0;
        }
    } catch (error) {
        console.error("pandit registration lookup failed:", safeError(error));
        return { error: "Registration is temporarily unavailable. Please try again later." };
    }
    if (hasProfile) redirect(withLang(lang, "/pandit/dashboard"));

    // Everything is validated before any account is created.
    let loggedIn = user !== null;
    const fail = (error: string, field: string | null = null): PanditRegisterState => ({
        error,
        field,
        accountCreated: loggedIn
    });

    const parsed = parsePandit(formData, true);
    if (!parsed.ok) return fail(parsed.template, parsed.field);

    const photo = photoError(formData.get("photo"));
    if (photo) return fail(photo, "photo");

    if (formData.get("consent") !== "on") {
        return fail(
            "Please confirm that the details are accurate and that we may verify them and show your public profile.",
            "consent"
        );
    }

    const name = String(parsed.pandit.name);
    const phone = String(parsed.pandit.phone);
    let userId = user?.id ?? "";
    let email = user?.email?.toLowerCase() ?? "";

    if (!user) {
        email = String(formData.get("email") ?? "").trim().toLowerCase().slice(0, 200);
        const password = String(formData.get("password") ?? "").slice(0, 200);
        if (!EMAIL.test(email)) return fail("Enter a valid email address.", "email");
        if (password.length < 8) return fail("Password must be at least 8 characters.", "password");

        let session: Session | null;
        try {
            session = await signUp(email, password, name, phone);
        } catch (error) {
            if (!(error instanceof AuthError)) return fail("Authentication service is temporarily unavailable.");
            if (/registered|exists/i.test(error.message)) {
                return fail(
                    "An account with this email already exists. Log in on the Pandit Login page, then submit this form again.",
                    "email"
                );
            }
            if (/password/i.test(error.message)) return fail("Password is too weak. Use at least 8 characters.", "password");
            return fail(error.message || "Signup failed. Please try again.");
        }

        // Without a session the account still needs email confirmation. Its id is not linked to a profile here,
        // so nothing is saved until the visitor logs in and submits again.
        if (!session) {
            return {
                notice:
                    "Your login was created, but you must confirm your email before your profile can be saved. Your profile has not been saved yet. After you confirm, log in on the Pandit Login page and submit this form again.",
                accountCreated: false
            };
        }
        await startSession(session);
        loggedIn = true;
        userId = session.user.id;
    }

    if (!email) return fail("Your login account has no email address.", "email");

    let photoUrl: string | null;
    try {
        photoUrl = await savePanditPhoto(formData.get("photo"));
    } catch (error) {
        console.error("pandit photo upload failed:", safeError(error));
        return fail("Your photo could not be uploaded. Please try again.", "photo");
    }

    let panditId: string | undefined;
    try {
        const row = await insertRowReturning<{ id: string }>("pandits", {
            ...parsed.pandit,
            user_id: userId,
            email,
            photo_url: photoUrl,
            approval_status: "pending",
            active: false
        });
        panditId = row?.id;
    } catch (error) {
        console.error("pandit insert failed:", safeError(error));
    }
    if (!panditId) return fail("We could not save your profile. Please try again in a few minutes.");

    try {
        await insertRow("pandit_details", {
            ...parsed.details,
            pandit_id: panditId,
            consent_at: new Date().toISOString()
        });
    } catch (error) {
        console.error("pandit details insert failed:", safeError(error));
        // Remove the half-saved profile so the visitor can submit again without a broken record.
        try {
            await deleteRow("pandits", panditId);
        } catch (cleanupError) {
            console.error("pandit cleanup failed:", safeError(cleanupError));
        }
        return fail("We could not save your profile. Please check your details and submit again.");
    }

    redirect(withLang(lang, "/pandit/dashboard"));
}
