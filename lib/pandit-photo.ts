/** Server-only: validates a pandit's profile photo and stores it in the public "media" bucket. */
import { randomUUID } from "node:crypto";
import { PHOTO_MAX_BYTES, PHOTO_TYPES } from "@/lib/pandit-registration";
import { mediaUrl, storage } from "@/lib/supabase";

/** An error message for a bad file, or null when the upload is acceptable or empty. */
export function photoError(file: FormDataEntryValue | null): string | null {
    if (!(file instanceof File) || !file.size) return null;
    if (!PHOTO_TYPES.includes(file.type)) return "Photo must be a JPG, PNG or WebP image.";
    if (file.size > PHOTO_MAX_BYTES) return "Photo must be 4 MB or smaller.";
    return null;
}

/** Returns the public URL, or null when no file was chosen. Call photoError first. */
export async function savePanditPhoto(file: FormDataEntryValue | null): Promise<string | null> {
    if (!(file instanceof File) || !file.size) return null;
    const name = `pandit-${randomUUID()}.${file.type.split("/")[1]}`;
    await storage(`object/media/${name}`, { method: "POST", body: file, contentType: file.type });
    return mediaUrl(name);
}
