import { NextResponse } from "next/server";
import { insertRow, insertRowReturning } from "@/lib/supabase";
import { currentUser } from "@/lib/user-session";
import { VENDOR_CATEGORIES } from "@/lib/marketplace-data";
import { isOwnPhotoUrl } from "@/app/api/vendors/_lib/vendor";

const text = (value: unknown, max: number): string => {
    const s = typeof value === "string" ? value.trim() : "";
    return s.length <= max ? s : "";
};

const isHttpUrl = (value: string): boolean => {
    if (!value) return true;
    try {
        const parsed = new URL(value);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch {
        return false;
    }
};

export async function POST(request: Request) {
    let body: Record<string, unknown>;
    try {
        body = Object(await request.json());
    } catch {
        return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
    }

    const name = text(body.name, 150);
    const phone = text(body.phone, 20);
    const email = text(body.email, 200);
    const address = text(body.address, 500);
    const city = text(body.city, 100);
    const pincode = text(body.pincode, 12);
    const category = text(body.category, 80);
    const serviceArea = text(body.serviceArea, 300);
    const kycDocUrl = text(body.kycDocUrl, 500);
    const bankAccountName = text(body.bankAccountName, 150);
    const bankIfsc = text(body.bankIfsc, 20).toUpperCase();
    const bankAccountLast4 = text(body.bankAccountLast4, 4);
    const bio = text(body.bio, 2000);

    const languages = Array.isArray(body.languages)
        ? body.languages
              .filter((item): item is string => typeof item === "string")
              .map((item) => item.trim())
              .filter((item) => item.length > 0 && item.length <= 40)
              .slice(0, 15)
        : [];

    let experienceYears: number | null = null;
    if (body.experienceYears !== undefined && body.experienceYears !== null && body.experienceYears !== "") {
        const parsed = Number(body.experienceYears);
        if (!Number.isFinite(parsed) || parsed < 0 || parsed > 80) {
            return NextResponse.json({ error: "invalid experienceYears" }, { status: 400 });
        }
        experienceYears = Math.round(parsed);
    }

    if (!name || !/^\+?[0-9 ]{10,16}$/.test(phone) || !address || !city || !pincode || !category) {
        return NextResponse.json({ error: "missing required vendor fields" }, { status: 400 });
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return NextResponse.json({ error: "invalid email" }, { status: 400 });
    }
    if (!VENDOR_CATEGORIES.includes(category)) {
        return NextResponse.json({ error: "invalid vendor category" }, { status: 400 });
    }
    if (!isHttpUrl(kycDocUrl)) {
        return NextResponse.json({ error: "invalid kycDocUrl" }, { status: 400 });
    }
    if (body.termsAccepted !== true) {
        return NextResponse.json({ error: "Please accept the Terms and Privacy Policy to register." }, { status: 400 });
    }
    if (bankAccountLast4 && !/^\d{4}$/.test(bankAccountLast4)) {
        return NextResponse.json({ error: "bankAccountLast4 must be 4 digits" }, { status: 400 });
    }

    const user = await currentUser().catch(() => null);

    const photoUrl = typeof body.photoUrl === "string" ? body.photoUrl.trim() : "";
    if (photoUrl && !(user && isOwnPhotoUrl(photoUrl, user.id))) {
        return NextResponse.json({ error: "Add the profile photo after signing in." }, { status: 400 });
    }

    const payload: Record<string, unknown> = {
        user_id: user?.id ?? null,
        name,
        phone,
        email: email || null,
        address,
        city,
        pincode,
        category,
        experience_years: experienceYears,
        languages,
        service_area: serviceArea,
        kyc_doc_url: kycDocUrl || null,
        photo_url: photoUrl || null,
        bank_account_name: bankAccountName || null,
        bank_ifsc: bankIfsc || null,
        bank_account_last4: bankAccountLast4 || null,
        bio,
        // Never allow clients to self-approve or activate vendor records.
        status: "pending",
        active: false
    };

    let inserted: { id?: string } | undefined;
    try {
        inserted = await insertRowReturning<{ id?: string }>("vendors", payload);
    } catch (error) {
        console.error("vendor registration failed", error);
        return NextResponse.json({ error: "could not submit registration" }, { status: 502 });
    }

    try {
        await insertRow("audit_logs", {
            actor: user?.email || phone,
            action: "vendor_registered",
            target_type: "vendor",
            target_id: inserted?.id ?? "",
            meta: { name, category, city, termsAccepted: true }
        });
    } catch (error) {
        console.error("audit log failed for vendor registration", error);
    }

    return NextResponse.json({ ok: true, id: inserted?.id ?? null }, { status: 201 });
}
