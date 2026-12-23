import { getAuthSettings } from "@/lib/gotrue";
import { selectRows, updateRow } from "@/lib/supabase";
import type { CurrentUser } from "@/lib/user-session";

/**
 * Links a pandit profile added by the Super Admin to the login that owns its email, so that
 * bookings for it reach that pandit's dashboard. Only for a verified email: with auto-confirm on,
 * anyone could sign up with another person's address and read their customers' bookings.
 */
export async function claimPanditByEmail(user: CurrentUser): Promise<void> {
    if (!user.email || !user.emailConfirmed) return;
    try {
        const own = await selectRows<{ id: string }>("pandits", `select=id&user_id=eq.${encodeURIComponent(user.id)}&limit=1`);
        if (own.length) return;
        const [row] = await selectRows<{ id: string }>(
            "pandits",
            `select=id&user_id=is.null&approval_status=eq.approved&email=eq.${encodeURIComponent(user.email.toLowerCase())}&order=created_at.asc&limit=1`
        );
        if (!row || (await getAuthSettings()).mailer_autoconfirm !== false) return;
        await updateRow("pandits", row.id, { user_id: user.id }, "user_id=is.null");
    } catch (error) {
        console.error("pandit profile claim failed", error);
    }
}
