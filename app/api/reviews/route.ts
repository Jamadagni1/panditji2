import { NextResponse } from "next/server";
import { insertRow, insertRowReturning, selectRows } from "@/lib/supabase";
import { currentUser } from "@/lib/user-session";
import { DEFAULT_LANG, isLang } from "@/lib/i18n/config";
import { serviceReviews } from "@/app/api/reviews/_lib/ratings";

export const dynamic = "force-dynamic";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NO_STORE = { "Cache-Control": "no-store" };

type ReviewRow = {
    id: string;
    created_at: string;
    name: string;
    city: string | null;
    rating: number;
    body: string;
    lang: string;
};

const text = (value: unknown, max: number): string => {
    const s = typeof value === "string" ? value.trim() : "";
    return s.length <= max ? s : "";
};

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const limitRaw = Number.parseInt(searchParams.get("limit") ?? "20", 10);
    const limit = Number.isFinite(limitRaw) ? Math.min(50, Math.max(1, limitRaw)) : 20;

    // ?serviceId=<uuid> returns approved reviews of bookings made for that service.
    const serviceId = searchParams.get("serviceId")?.trim() ?? "";
    if (serviceId && !UUID_RE.test(serviceId)) {
        return NextResponse.json({ error: "invalid serviceId" }, { status: 400 });
    }

    try {
        const reviews = serviceId
            ? await serviceReviews(serviceId, limit)
            : await selectRows<ReviewRow>(
                  "reviews",
                  `select=id,created_at,name,city,rating,body,lang&approved=eq.true&order=created_at.desc&limit=${limit}`,
                  60
              );
        return NextResponse.json({ reviews, source: "supabase" });
    } catch {
        return NextResponse.json({ reviews: [], source: "empty" });
    }
}

export async function POST(request: Request) {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "login required" }, { status: 401, headers: NO_STORE });

    let body: Record<string, unknown>;
    try {
        body = Object(await request.json());
    } catch {
        return NextResponse.json({ error: "invalid JSON" }, { status: 400, headers: NO_STORE });
    }

    const name = text(body.name, 100) || (user.name ?? "").trim().slice(0, 100);
    const city = text(body.city, 100) || null;
    const reviewBody = text(body.body, 1000);
    const lang = isLang(body.lang) ? body.lang : DEFAULT_LANG;
    const rating = typeof body.rating === "number" ? Math.round(body.rating) : Number.parseInt(String(body.rating ?? ""), 10);
    const rawBookingId = typeof body.bookingId === "string" ? body.bookingId.trim() : "";

    if (!name || !reviewBody || !Number.isInteger(rating) || rating < 1 || rating > 5) {
        return NextResponse.json({ error: "Please provide a rating (1-5) and your review message." }, { status: 400, headers: NO_STORE });
    }

    let bookingId: string | null = null;
    if (rawBookingId) {
        if (!UUID_RE.test(rawBookingId)) {
            return NextResponse.json({ error: "invalid bookingId" }, { status: 400, headers: NO_STORE });
        }
        try {
            const rows = await selectRows<{ id: string; user_id: string | null; status: string }>(
                "bookings",
                `select=id,user_id,status&id=eq.${encodeURIComponent(rawBookingId)}&limit=1`
            );
            const booking = rows[0];
            if (!booking || booking.user_id !== user.id) {
                return NextResponse.json({ error: "Booking not found for this account." }, { status: 403, headers: NO_STORE });
            }
            if (booking.status !== "done") {
                return NextResponse.json({ error: "Reviews can be submitted once the service is completed." }, { status: 409, headers: NO_STORE });
            }
            bookingId = booking.id;
        } catch (error) {
            console.error("review booking check failed", error);
            return NextResponse.json({ error: "Could not verify booking." }, { status: 502, headers: NO_STORE });
        }
    }

    try {
        const created = await insertRowReturning<{ id: string }>("reviews", {
            user_id: user.id,
            booking_id: bookingId,
            name,
            city,
            rating,
            body: reviewBody,
            lang,
            // Hidden until approved in /admin/reviews.
            approved: false
        });

        try {
            await insertRow("audit_logs", {
                actor: user.email || user.id,
                action: "review_submitted",
                target_type: "review",
                target_id: created?.id ?? null,
                meta: { bookingId, rating }
            });
        } catch {
            // Best-effort audit trail.
        }

        return NextResponse.json({ ok: true, id: created?.id ?? null, pendingApproval: true }, { status: 201, headers: NO_STORE });
    } catch (error) {
        console.error("review save failed", error);
        return NextResponse.json({ error: "Could not submit review." }, { status: 502, headers: NO_STORE });
    }
}
