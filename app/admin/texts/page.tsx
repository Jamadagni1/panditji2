import { redirect } from "next/navigation";
import { adminEmail } from "@/lib/admin-auth";
import { getTextOverrides } from "@/lib/content";
import { LANGS, isLang } from "@/lib/i18n/config";
import { sortEntries, textEntries } from "@/lib/admin-texts";
import { saveTexts } from "../actions";
import Shell from "../Shell";

export const dynamic = "force-dynamic";

const PAGE = 40;
type Props = { searchParams: Promise<{ lang?: string; q?: string; p?: string; ok?: string; err?: string }> };

export default async function TextsPage({ searchParams }: Props) {
    const email = await adminEmail();
    if (!email) redirect("/admin");
    const sp = await searchParams;
    const lang = isLang(sp.lang) ? sp.lang : "hi";
    const q = (sp.q ?? "").trim().slice(0, 60);
    const page = Math.max(0, Number(sp.p) || 0);

    const [entries, overrides] = await Promise.all([textEntries(lang), getTextOverrides(lang)]);
    const needle = q.toLowerCase();
    const all = sortEntries(entries).filter((e) => !needle || e.key.toLowerCase().includes(needle) || (overrides[e.key] ?? e.base).toLowerCase().includes(needle) || e.hint.toLowerCase().includes(needle));
    const shown = all.slice(page * PAGE, page * PAGE + PAGE);
    const url = (p: number) => `/admin/texts?lang=${lang}&q=${encodeURIComponent(q)}&p=${p}`;

    return (
        <Shell email={email} active="texts" title="Site texts" flash={{ ok: sp.ok, err: sp.err }}>
            <p className="muted">Every heading, button and sentence on the site, per language. Short ids (hero_h1, nav_home…) come first. Change a text and save; clear it to restore the original. {Object.keys(overrides).length} changed in this language.</p>
            <form className="filters" method="get">
                <select name="lang" defaultValue={lang}>
                    {LANGS.map((l) => <option key={l.code} value={l.code}>{l.name} ({l.code})</option>)}
                </select>
                <input name="q" defaultValue={q} placeholder="Search text or id" />
                <button type="submit">Search</button>
            </form>
            <p className="muted">{all.length} texts · page {page + 1} of {Math.max(1, Math.ceil(all.length / PAGE))}</p>

            <form action={saveTexts} className="list">
                <input type="hidden" name="lang" value={lang} />
                <input type="hidden" name="back" value={url(page)} />
                <input type="hidden" name="n" value={shown.length} />
                {shown.map((e, i) => (
                    <label className="card field" key={e.key}>
                        <span>
                            {e.key.length > 70 ? `${e.key.slice(0, 70)}…` : e.key}
                            {overrides[e.key] !== undefined && <span className="tag new">edited</span>}
                        </span>
                        <input type="hidden" name={`k${i}`} value={e.key} />
                        <textarea name={`v${i}`} rows={2} maxLength={2000} defaultValue={overrides[e.key] ?? e.base} placeholder={e.hint ? `Built-in: ${e.hint}` : ""} />
                    </label>
                ))}
                {!shown.length && <p className="muted">No texts match.</p>}
                {shown.length > 0 && <button type="submit">Save this page</button>}
            </form>
            <div className="actions">
                {page > 0 && <a href={url(page - 1)}>← Previous</a>}
                {(page + 1) * PAGE < all.length && <a href={url(page + 1)}>Next →</a>}
            </div>
        </Shell>
    );
}
