import { revalidatePath, revalidateTag } from "next/cache";

/** Re-renders the public pages that show pandit profiles and puja listings. Call after any change that alters what the public sees. */
export function revalidatePanditContent() {
    revalidatePath("/", "layout");
    revalidateTag("content");
}
