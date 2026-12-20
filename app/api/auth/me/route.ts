import { NextResponse } from "next/server";
import { currentUser } from "@/lib/user-session";

export const dynamic = "force-dynamic";

export async function GET() {
    try {
        return NextResponse.json({ user: await currentUser() }, { headers: { "Cache-Control": "no-store" } });
    } catch (error) {
        console.error("/api/auth/me failed", error);
        return NextResponse.json({ user: null }, { headers: { "Cache-Control": "no-store" } });
    }
}
