import { FALLBACK_SERVICES, type ServiceItem } from "@/lib/marketplace-data";

/** A catalogue service as returned by /api/services. `rating` is 0 and `reviewCount` is 0 until real approved reviews exist. */
export type ServiceListItem = ServiceItem & {
    photoUrl: string;
    timeSlots: string[];
    reviewCount: number;
    vendorId: string | null;
};

/** Static fallback catalogue, without the fabricated ratings it used to carry. */
export const fallbackListItems = (): ServiceListItem[] =>
    FALLBACK_SERVICES.map((svc) => ({
        ...svc,
        rating: 0,
        reviewCount: 0,
        photoUrl: "",
        timeSlots: [],
        vendorId: null
    }));
