import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";
import { resourceArea, resourceByKey, resourceDeletable, type Field, type Resource } from "@/lib/admin-resources";
import { selectRows } from "@/lib/supabase";
import { moveRow, removeRow, saveRow, seedResource } from "../actions";
import Shell from "../Shell";

export const dynamic = "force-dynamic";

type Row = Record<string, unknown>;
type Props = { params: Promise<{ resource: string }>; searchParams: Promise<{ q?: string; ok?: string; err?: string }> };

function show(value: unknown): string {
    if (value === null || value === undefined) return "";
    return typeof value === "object" ? JSON.stringify(value) : String(value);
}

function Input({ f, value, locked }: { f: Field; value?: unknown; locked?: boolean }) {
    const common = { name: f.name, required: f.required, maxLength: f.max, disabled: locked };
    let input: React.ReactNode;
    if (f.type === "textarea") input = <textarea {...common} rows={3} defaultValue={show(value)} />;
    else if (f.type === "bool") input = <input type="checkbox" name={f.name} defaultChecked={value === undefined ? f.initial === "1" : value === true} />;
    else if (f.type === "select")
        input = (
            <select {...common} defaultValue={show(value) || f.options?.[0]}>
                {f.options?.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
        );
    else if (f.type === "date") input = <input {...common} type="date" defaultValue={show(value)} />;
    else if (f.type === "number") input = <input {...common} type="number" step={1} defaultValue={show(value) || (value === undefined ? f.initial : "")} />;
    else if (f.type === "list") input = <input {...common} defaultValue={Array.isArray(value) ? value.join(", ") : ""} />;
    else if (f.type === "json") input = <textarea {...common} rows={2} defaultValue={value === undefined ? "" : JSON.stringify(value)} />;
    else input = <input {...common} defaultValue={value === undefined ? f.initial : show(value)} />;
    return (
        <label className={`field ${f.type}`}>
            <span>{f.label}{f.required && " *"}</span>
            {input}
            {f.help && <small className="muted">{f.help}</small>}
        </label>
    );
}

function Form({ r, row }: { r: Resource; row?: Row }) {
    const id = row ? String(row[r.pk ?? "id"]) : "";
    return (
        <form action={saveRow} className="rform">
            <input type="hidden" name="resource" value={r.key} />
            <input type="hidden" name="id" value={id} />
            {r.fields.map((f) => (
                <Input key={f.name} f={f} value={row?.[f.name]} locked={!!row && f.name === r.pk} />
            ))}
            <button type="submit">{row ? "Save" : "Add"}</button>
        </form>
    );
}

export default async function ResourcePage({ params, searchParams }: Props) {
    const r = resourceByKey((await params).resource);
    if (!r) notFound();
    const admin = await requireAdmin(resourceArea(r));
    const { q, ok, err } = await searchParams;

    const query = new URLSearchParams({ select: "*", order: r.order, limit: "500" });
    const term = (q ?? "").replace(/[^\p{L}\p{N} +@.-]/gu, "").slice(0, 50);
    if (term && r.search.length) query.set("or", `(${r.search.map((c) => `${c}.ilike.*${term}*`).join(",")})`);

    let rows: Row[] = [];
    let failure = "";
    try {
        rows = await selectRows<Row>(r.table, query.toString());
    } catch (e) {
        failure = e instanceof Error ? e.message.slice(0, 300) : "load failed";
    }

    const pk = r.pk ?? "id";
    return (
        <Shell email={admin.username} role={admin.role} active={r.key} title={r.label} flash={{ ok, err: err ?? failure }}>
            {r.hint && <p className="muted">{r.hint}</p>}
            <form className="filters" method="get">
                <input name="q" defaultValue={term} placeholder="Search" />
                <button type="submit">Search</button>
                {r.seed && !rows.length && !term && !failure && (
                    <button type="submit" formAction={seedResource} name="resource" value={r.key} className="ghost">
                        Import the site&apos;s built-in items
                    </button>
                )}
            </form>

            {!r.noCreate && (
                <details className="card">
                    <summary><strong>+ Add new</strong></summary>
                    <Form r={r} />
                </details>
            )}

            <p className="muted">{rows.length} shown{r.sortable && " · order here is the order on the site"}</p>
            <div className="list">
                {rows.map((row, n) => (
                    <article className="card" key={String(row[pk])}>
                        <details>
                            <summary>
                                <strong>{show(row[r.summary[0]]).slice(0, 80) || "(empty)"}</strong>
                                {r.summary.slice(1).map((c) => (
                                    <span className="muted sum" key={c}>{show(row[c]).slice(0, 60)}</span>
                                ))}
                                {row.active === false && <span className="tag cancelled">hidden</span>}
                                {row.approved === false && <span className="tag new">pending</span>}
                            </summary>
                            <Form r={r} row={row} />
                        </details>
                        <div className="actions">
                            {r.sortable && (
                                <>
                                    <form action={moveRow}>
                                        <input type="hidden" name="resource" value={r.key} />
                                        <input type="hidden" name="id" value={String(row[pk])} />
                                        <input type="hidden" name="dir" value="up" />
                                        <button type="submit" className="ghost" disabled={n === 0} aria-label="Move up">↑</button>
                                    </form>
                                    <form action={moveRow}>
                                        <input type="hidden" name="resource" value={r.key} />
                                        <input type="hidden" name="id" value={String(row[pk])} />
                                        <input type="hidden" name="dir" value="down" />
                                        <button type="submit" className="ghost" disabled={n === rows.length - 1} aria-label="Move down">↓</button>
                                    </form>
                                </>
                            )}
                            {resourceDeletable(r) && (
                                <details className="del">
                                    <summary>Delete</summary>
                                    <form action={removeRow}>
                                        <input type="hidden" name="resource" value={r.key} />
                                        <input type="hidden" name="id" value={String(row[pk])} />
                                        <button type="submit" className="danger">Confirm delete</button>
                                    </form>
                                </details>
                            )}
                        </div>
                    </article>
                ))}
                {!rows.length && !failure && <p className="muted">Nothing here yet.</p>}
            </div>
        </Shell>
    );
}
