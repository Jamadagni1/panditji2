import { NextResponse } from "next/server";
import { apiAdmin } from "@/lib/admin-auth";
import { selectRows } from "@/lib/supabase";
import { csvCell } from "../_lib/csv";

export const dynamic = "force-dynamic";

const COLUMNS = [
    ["reference", "Reference"],
    ["created_at", "Created (IST)"],
    ["full_name", "Name"],
    ["phone", "Phone"],
    ["booking_kind", "Type"],
    ["pooja_type", "Pooja"],
    ["pooja_date", "Pooja date"],
    ["time_slot", "Time slot"],
    ["city", "City"],
    ["address", "Address"],
    ["status", "Status"],
    ["tracking_stage", "Tracking stage"],
    ["payment_status", "Payment status"],
    ["amount_paise", "Amount (INR)"],
    ["price_verified", "Price verified"],
    ["customer_timezone", "Customer timezone"],
    ["video_link", "Video link"]
] as const;

type BookingRow = Record<string, unknown>;

const formatCell = (key: string, value: unknown): unknown => {
    if (value === null || value === undefined) return "";
    if (key === "amount_paise" && typeof value === "number") return (value / 100).toFixed(2);
    if (key === "created_at" && typeof value === "string") {
        return new Date(value).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
    }
    return value;
};

/** Bookings as CSV. Optional ?kind= and ?status= filter (lowercase words only). Columns missing from the schema come out blank. */
export async function GET(request: Request) {
    const admin = await apiAdmin("bookings");
    if (admin === "unauthenticated") return NextResponse.json({ error: "login required" }, { status: 401 });
    if (admin === "forbidden") return NextResponse.json({ error: "forbidden" }, { status: 403 });

    const { searchParams } = new URL(request.url);
    const kind = searchParams.get("kind") ?? "";
    const status = searchParams.get("status") ?? "";
    const query = new URLSearchParams({ select: "*", order: "created_at.desc", limit: "5000" });
    if (/^[a-z_]{1,30}$/.test(kind)) query.set("booking_kind", `eq.${kind}`);
    if (/^[a-z_]{1,30}$/.test(status)) query.set("status", `eq.${status}`);

    let rows: BookingRow[];
    try {
        rows = await selectRows<BookingRow>("bookings", query.toString());
    } catch (error) {
        console.error("bookings csv failed", error);
        return NextResponse.json({ error: "could not load bookings" }, { status: 502 });
    }

    const header = COLUMNS.map(([, label]) => csvCell(label)).join(",");
    const lines = rows.map((row) => COLUMNS.map(([key]) => csvCell(formatCell(key, row[key]))).join(","));
    const dateStamp = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    return new Response(`${header}\n${lines.join("\n")}\n`, {
        status: 200,
        headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": `attachment; filename="panditji-seva-bookings-${dateStamp}.csv"`,
            "Cache-Control": "no-store"
        }
    });
}
