import { insertRow } from "@/lib/supabase";

/** Writes one row to audit_logs. A failed write is logged, not thrown, so it never blocks the admin's change. */
export async function recordAudit(actor: string, action: string, targetType: string, targetId: string, meta?: Record<string, unknown>) {
    try {
        await insertRow("audit_logs", { actor, action, target_type: targetType, target_id: targetId, meta: meta ?? null });
    } catch (error) {
        console.error("audit log failed", action, error);
    }
}
