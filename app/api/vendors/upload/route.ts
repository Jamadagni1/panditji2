import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { storage } from "@/lib/supabase";
import { currentUser } from "@/lib/user-session";
import { rateLimit } from "@/lib/rate-limit";
import { mediaPhotoUrl } from "@/app/api/vendors/_lib/vendor";

const MAX_BYTES = 3 * 1024 * 1024;
const NO_STORE = { "Cache-Control": "no-store" };

type ImageKind = { ext: "jpg" | "png" | "webp"; mime: string };

/** Detects the real image type from magic bytes; the browser-supplied type is ignored. */
function sniffImage(bytes: Uint8Array): ImageKind | null {
    const ascii = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));
    if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
        return { ext: "jpg", mime: "image/jpeg" };
    }
    if (bytes.length >= 8 && ascii(0, 8) === "\x89PNG\r\n\x1a\n") {
        return { ext: "png", mime: "image/png" };
    }
    if (bytes.length >= 12 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") {
        return { ext: "webp", mime: "image/webp" };
    }
    return null;
}

/** Stores a vendor profile or service photo in the public "media" bucket. KYC documents must never use this route. */
export async function POST(request: Request) {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "login required" }, { status: 401, headers: NO_STORE });
    if (!rateLimit(`vendor-upload:${user.id}`, 30, 60 * 60_000)) {
        return NextResponse.json({ error: "Too many uploads. Please try again later." }, { status: 429, headers: NO_STORE });
    }

    let form: FormData;
    try {
        form = await request.formData();
    } catch {
        return NextResponse.json({ error: "Upload must be sent as multipart form data." }, { status: 400, headers: NO_STORE });
    }
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) {
        return NextResponse.json({ error: "Choose an image file to upload." }, { status: 400, headers: NO_STORE });
    }
    if (file.size > MAX_BYTES) {
        return NextResponse.json({ error: "Image must be 3 MB or smaller." }, { status: 400, headers: NO_STORE });
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    if (bytes.byteLength > MAX_BYTES) {
        return NextResponse.json({ error: "Image must be 3 MB or smaller." }, { status: 400, headers: NO_STORE });
    }
    const kind = sniffImage(bytes);
    if (!kind) {
        return NextResponse.json({ error: "Only JPEG, PNG or WebP images are allowed." }, { status: 415, headers: NO_STORE });
    }

    const path = `vendors/${user.id}/${randomUUID()}.${kind.ext}`;
    try {
        await storage(`object/media/${path}`, {
            method: "POST",
            body: new Blob([bytes], { type: kind.mime }),
            contentType: kind.mime
        });
    } catch (error) {
        console.error("vendor photo upload failed", error);
        return NextResponse.json({ error: "Could not upload the photo. Please try again." }, { status: 502, headers: NO_STORE });
    }

    return NextResponse.json({ ok: true, url: mediaPhotoUrl(path) }, { status: 201, headers: NO_STORE });
}
