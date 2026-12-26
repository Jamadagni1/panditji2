export const VENDOR_PHOTO_MAX_BYTES = 3 * 1024 * 1024;

export type VendorUploadResult = { ok: true; url: string } | { ok: false; error: string };

/** Uploads a profile or service photo through /api/vendors/upload. KYC documents are never sent here. */
export async function uploadVendorPhoto(file: File): Promise<VendorUploadResult> {
    if (file.size > VENDOR_PHOTO_MAX_BYTES) return { ok: false, error: "Image must be 3 MB or smaller." };
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/vendors/upload", { method: "POST", body: form });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || typeof data?.url !== "string") {
        return { ok: false, error: typeof data?.error === "string" ? data.error : "Could not upload the photo." };
    }
    return { ok: true, url: data.url };
}
