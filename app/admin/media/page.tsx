import { redirect } from "next/navigation";
import { adminEmail } from "@/lib/admin-auth";
import { mediaUrl, storage } from "@/lib/supabase";
import { deleteMedia, uploadMedia } from "../actions";
import Shell from "../Shell";

export const dynamic = "force-dynamic";

type Obj = { name: string; metadata?: { size?: number } | null };
type Props = { searchParams: Promise<{ ok?: string; err?: string }> };

export default async function MediaPage({ searchParams }: Props) {
    const email = await adminEmail();
    if (!email) redirect("/admin");
    const { ok, err } = await searchParams;

    let files: Obj[] = [];
    let failure = "";
    try {
        const response = await storage("object/list/media", {
            method: "POST",
            contentType: "application/json",
            body: JSON.stringify({ prefix: "", limit: 200, sortBy: { column: "created_at", order: "desc" } })
        });
        files = ((await response.json()) as Obj[]).filter((f) => f.metadata);
    } catch (e) {
        failure = e instanceof Error ? e.message.slice(0, 300) : "load failed";
    }

    return (
        <Shell email={email} active="media" title="Media" flash={{ ok, err: err ?? failure }}>
            <form action={uploadMedia} className="filters">
                <input type="file" name="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" required />
                <button type="submit">Upload (max 4 MB)</button>
            </form>
            <p className="muted">Copy an image URL into any Photo URL field.</p>
            <div className="media">
                {files.map((f) => (
                    <article className="card" key={f.name}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={mediaUrl(f.name)} alt={f.name} loading="lazy" />
                        <input readOnly value={mediaUrl(f.name)} aria-label="Image URL" />
                        <details className="del">
                            <summary>Delete</summary>
                            <form action={deleteMedia}>
                                <input type="hidden" name="name" value={f.name} />
                                <button type="submit" className="danger">Confirm delete</button>
                            </form>
                        </details>
                    </article>
                ))}
                {!files.length && !failure && <p className="muted">No uploads yet.</p>}
            </div>
        </Shell>
    );
}
