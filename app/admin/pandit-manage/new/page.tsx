import Link from "next/link";
import { redirect } from "next/navigation";
import { adminEmail } from "@/lib/admin-auth";
import Shell from "../../Shell";
import PanditForm from "../pandit-form";
import { createPandit } from "../actions";
import { toFormValues } from "../values";

export const dynamic = "force-dynamic";

export default async function NewPanditPage() {
    const email = await adminEmail();
    if (!email) redirect("/admin");

    return (
        <Shell email={email} active="pandit-manage" title="Add pandit">
            <p className="muted">
                <Link href="/admin/pandit-manage">Back to all pandits</Link> · Creates a profile without a login account. It is live as soon as
                status is approved and Live is ticked (both are on by default).
            </p>
            <PanditForm
                action={createPandit}
                initial={toFormValues({ approval_status: "approved", active: true }, null)}
                submitLabel="Add pandit"
            />
        </Shell>
    );
}
