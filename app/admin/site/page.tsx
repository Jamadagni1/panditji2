import { redirect } from "next/navigation";
import { adminEmail } from "@/lib/admin-auth";
import { getSiteConfig } from "@/lib/content";
import { CONFIG_FIELDS, DEFAULT_CONFIG } from "@/lib/site-config-defaults";
import { saveSiteConfig } from "../actions";
import Shell from "../Shell";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ ok?: string; err?: string }> };

export default async function SitePage({ searchParams }: Props) {
    const email = await adminEmail();
    if (!email) redirect("/admin");
    const { ok, err } = await searchParams;
    const config = await getSiteConfig();

    return (
        <Shell email={email} active="site" title="Site info" flash={{ ok, err }}>
            <p className="muted">Phone, WhatsApp, email, social links, hero counters and background video. Empty = the built-in default.</p>
            <form action={saveSiteConfig} className="card rform">
                {CONFIG_FIELDS.map((f) => (
                    <label className="field" key={f.name}>
                        <span>{f.label}</span>
                        <input name={f.name} defaultValue={config[f.name] === DEFAULT_CONFIG[f.name] ? "" : config[f.name]} placeholder={DEFAULT_CONFIG[f.name]} maxLength={300} />
                        {f.help && <small className="muted">{f.help}</small>}
                    </label>
                ))}
                <button type="submit">Save</button>
            </form>
        </Shell>
    );
}
