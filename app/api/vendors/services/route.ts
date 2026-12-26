import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { deleteRow, insertRow, insertRowReturning, selectRows, updateRow } from "@/lib/supabase";
import { currentUser } from "@/lib/user-session";
import { rateLimit } from "@/lib/rate-limit";
import {
    SLOT_RE,
    UUID_RE,
    categoryKeyFor,
    isOwnPhotoUrl,
    loadVendorForUser,
    stringList,
    text,
    type VendorRow
} from "@/app/api/vendors/_lib/vendor";

const NO_STORE = { "Cache-Control": "no-store" };
const SERVICE_TYPES = ["online", "offline", "both"] as const;
const MAX_PRICE_RUPEES = 100000;

type ServiceFields = {
    name: string;
    tag: string;
    descr: string;
    duration: string;
    pricePaise: number;
    cities: string[];
    languages: string[];
    serviceType: (typeof SERVICE_TYPES)[number];
    includes: string[];
    excludes: string[];
    cancellationPolicy: string;
    photoUrl: string | null;
    timeSlots: string[];
};

type ServiceRowDb = {
    id: string;
    vendor_id: string | null;
    slug: string;
    name: string;
    tag: string | null;
    descr: string | null;
    duration: string | null;
    price_paise: number | null;
    cities: string[] | null;
    languages: string[] | null;
    service_type: string | null;
    includes: string[] | null;
    excludes: string[] | null;
    cancellation_policy: string | null;
    photo_url: string | null;
    time_slots: string[] | null;
    approval_status: string;
    active: boolean;
    category: string;
    created_at: string;
};

const slugify = (value: string): string =>
    value
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 60) || "service";

function parseServiceFields(body: Record<string, unknown>, userId: string): ServiceFields | string {
    const name = text(body.name, 150);
    if (!name) return "Service name is required (up to 150 characters).";

    const priceRupees =
        typeof body.price === "number"
            ? body.price
            : typeof body.price === "string" && body.price.trim() !== ""
              ? Number(body.price)
              : Number.NaN;
    if (!Number.isFinite(priceRupees) || priceRupees < 0 || priceRupees > MAX_PRICE_RUPEES) {
        return `Price must be between 0 and ${MAX_PRICE_RUPEES} rupees.`;
    }

    const serviceType = (SERVICE_TYPES as readonly string[]).includes(String(body.serviceType))
        ? (body.serviceType as ServiceFields["serviceType"])
        : "both";

    const photoRaw = typeof body.photoUrl === "string" ? body.photoUrl.trim() : "";
    if (photoRaw && !isOwnPhotoUrl(photoRaw, userId)) return "Upload the photo first, then save the service.";

    return {
        name,
        tag: text(body.tag, 60),
        descr: text(body.descr, 2000),
        duration: text(body.duration, 100),
        pricePaise: Math.round(priceRupees * 100),
        cities: stringList(body.cities, 30, 60),
        languages: stringList(body.languages, 15, 40),
        serviceType,
        includes: stringList(body.includes, 20, 200),
        excludes: stringList(body.excludes, 20, 200),
        cancellationPolicy: text(body.cancellationPolicy, 1000),
        photoUrl: photoRaw || null,
        timeSlots: stringList(body.timeSlots, 30, 11).filter((slot) => SLOT_RE.test(slot))
    };
}

/** Column values for service_catalog. Approval and activation are never set here: the admin sets them. */
const toColumns = (f: ServiceFields) => ({
    name: f.name,
    tag: f.tag,
    descr: f.descr,
    duration: f.duration,
    price_paise: f.pricePaise,
    cities: f.cities,
    languages: f.languages,
    service_type: f.serviceType,
    includes: f.includes,
    excludes: f.excludes,
    cancellation_policy: f.cancellationPolicy,
    photo_url: f.photoUrl,
    time_slots: f.timeSlots
});

async function vendorOrResponse(userId: string): Promise<VendorRow | NextResponse> {
    try {
        const vendor = await loadVendorForUser(userId);
        if (!vendor) return NextResponse.json({ error: "vendor profile not found" }, { status: 404, headers: NO_STORE });
        return vendor;
    } catch (error) {
        console.error("vendor fetch failed", error);
        return NextResponse.json({ error: "could not load vendor" }, { status: 502, headers: NO_STORE });
    }
}

async function ownedServiceOrResponse(serviceId: string, vendorId: string): Promise<NextResponse | null> {
    try {
        const rows = await selectRows<{ id: string; vendor_id: string | null }>(
            "service_catalog",
            `select=id,vendor_id&id=eq.${encodeURIComponent(serviceId)}&limit=1`
        );
        if (!rows[0] || rows[0].vendor_id !== vendorId) {
            return NextResponse.json({ error: "service not found" }, { status: 404, headers: NO_STORE });
        }
        return null;
    } catch (error) {
        console.error("vendor service lookup failed", error);
        return NextResponse.json({ error: "could not load service" }, { status: 502, headers: NO_STORE });
    }
}

export async function GET() {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "login required" }, { status: 401, headers: NO_STORE });
    const vendor = await vendorOrResponse(user.id);
    if (vendor instanceof NextResponse) return vendor;

    try {
        const rows = await selectRows<ServiceRowDb>(
            "service_catalog",
            `select=id,vendor_id,slug,name,tag,descr,duration,price_paise,cities,languages,service_type,includes,excludes,cancellation_policy,photo_url,time_slots,approval_status,active,category,created_at&vendor_id=eq.${encodeURIComponent(vendor.id)}&order=created_at.desc&limit=200`
        );
        return NextResponse.json(
            {
                vendorStatus: vendor.status,
                services: rows.map((r) => ({
                    id: r.id,
                    name: r.name,
                    tag: r.tag ?? "",
                    descr: r.descr ?? "",
                    duration: r.duration ?? "",
                    price: Math.round((Number(r.price_paise) || 0) / 100),
                    cities: r.cities ?? [],
                    languages: r.languages ?? [],
                    serviceType: r.service_type ?? "both",
                    includes: r.includes ?? [],
                    excludes: r.excludes ?? [],
                    cancellationPolicy: r.cancellation_policy ?? "",
                    photoUrl: r.photo_url ?? "",
                    timeSlots: r.time_slots ?? [],
                    approvalStatus: r.approval_status,
                    active: r.active,
                    createdAt: r.created_at
                }))
            },
            { headers: NO_STORE }
        );
    } catch (error) {
        console.error("vendor services fetch failed", error);
        return NextResponse.json({ error: "could not load services" }, { status: 502, headers: NO_STORE });
    }
}

export async function POST(request: Request) {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "login required" }, { status: 401, headers: NO_STORE });
    if (!rateLimit(`vendor-service:${user.id}`, 60, 60 * 60_000)) {
        return NextResponse.json({ error: "Too many changes. Please try again later." }, { status: 429, headers: NO_STORE });
    }

    let body: Record<string, unknown>;
    try {
        body = Object(await request.json());
    } catch {
        return NextResponse.json({ error: "invalid JSON" }, { status: 400, headers: NO_STORE });
    }

    const vendor = await vendorOrResponse(user.id);
    if (vendor instanceof NextResponse) return vendor;
    if (vendor.status !== "approved") {
        return NextResponse.json(
            { error: "Your partner profile must be approved before you can add services." },
            { status: 403, headers: NO_STORE }
        );
    }

    const parsed = parseServiceFields(body, user.id);
    if (typeof parsed === "string") return NextResponse.json({ error: parsed }, { status: 400, headers: NO_STORE });

    let inserted: { id?: string } | undefined;
    try {
        inserted = await insertRowReturning<{ id?: string }>("service_catalog", {
            ...toColumns(parsed),
            vendor_id: vendor.id,
            slug: `${slugify(parsed.name)}-${randomUUID().slice(0, 8)}`,
            category: categoryKeyFor(vendor.category),
            provider_name: vendor.name.slice(0, 150),
            // Every new or edited vendor service waits for admin approval before it is listed.
            approval_status: "pending",
            active: false
        });
    } catch (error) {
        console.error("vendor service create failed", error);
        return NextResponse.json({ error: "could not save service" }, { status: 502, headers: NO_STORE });
    }

    try {
        await insertRow("audit_logs", {
            actor: user.email || user.id,
            action: "vendor_service_created",
            target_type: "service",
            target_id: inserted?.id ?? "",
            meta: { vendorId: vendor.id, name: parsed.name }
        });
    } catch (error) {
        console.error("audit log failed", error);
    }

    return NextResponse.json({ ok: true, id: inserted?.id ?? null, approvalStatus: "pending" }, { status: 201, headers: NO_STORE });
}

export async function PATCH(request: Request) {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "login required" }, { status: 401, headers: NO_STORE });
    if (!rateLimit(`vendor-service:${user.id}`, 60, 60 * 60_000)) {
        return NextResponse.json({ error: "Too many changes. Please try again later." }, { status: 429, headers: NO_STORE });
    }

    let body: Record<string, unknown>;
    try {
        body = Object(await request.json());
    } catch {
        return NextResponse.json({ error: "invalid JSON" }, { status: 400, headers: NO_STORE });
    }
    const serviceId = typeof body.id === "string" ? body.id.trim() : "";
    if (!UUID_RE.test(serviceId)) return NextResponse.json({ error: "invalid service id" }, { status: 400, headers: NO_STORE });

    const vendor = await vendorOrResponse(user.id);
    if (vendor instanceof NextResponse) return vendor;
    if (vendor.status !== "approved") {
        return NextResponse.json(
            { error: "Your partner profile must be approved before you can edit services." },
            { status: 403, headers: NO_STORE }
        );
    }
    const owned = await ownedServiceOrResponse(serviceId, vendor.id);
    if (owned) return owned;

    const parsed = parseServiceFields(body, user.id);
    if (typeof parsed === "string") return NextResponse.json({ error: parsed }, { status: 400, headers: NO_STORE });

    try {
        // Editing an approved service sends it back to pending: the edited version needs admin approval again.
        await updateRow(
            "service_catalog",
            serviceId,
            { ...toColumns(parsed), approval_status: "pending", active: false },
            `vendor_id=eq.${encodeURIComponent(vendor.id)}`
        );
    } catch (error) {
        console.error("vendor service update failed", error);
        return NextResponse.json({ error: "could not update service" }, { status: 502, headers: NO_STORE });
    }

    try {
        await insertRow("audit_logs", {
            actor: user.email || user.id,
            action: "vendor_service_updated",
            target_type: "service",
            target_id: serviceId,
            meta: { vendorId: vendor.id }
        });
    } catch (error) {
        console.error("audit log failed", error);
    }

    return NextResponse.json({ ok: true, id: serviceId, approvalStatus: "pending" }, { headers: NO_STORE });
}

export async function DELETE(request: Request) {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "login required" }, { status: 401, headers: NO_STORE });

    const serviceId = new URL(request.url).searchParams.get("id")?.trim() ?? "";
    if (!UUID_RE.test(serviceId)) return NextResponse.json({ error: "invalid service id" }, { status: 400, headers: NO_STORE });

    const vendor = await vendorOrResponse(user.id);
    if (vendor instanceof NextResponse) return vendor;
    const owned = await ownedServiceOrResponse(serviceId, vendor.id);
    if (owned) return owned;

    try {
        await deleteRow("service_catalog", serviceId);
    } catch (error) {
        console.error("vendor service delete failed", error);
        return NextResponse.json({ error: "could not delete service" }, { status: 502, headers: NO_STORE });
    }

    try {
        await insertRow("audit_logs", {
            actor: user.email || user.id,
            action: "vendor_service_deleted",
            target_type: "service",
            target_id: serviceId,
            meta: { vendorId: vendor.id }
        });
    } catch (error) {
        console.error("audit log failed", error);
    }

    return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
