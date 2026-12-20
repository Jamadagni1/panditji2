import { NextResponse } from "next/server";
import { insertRowReturning, selectRows } from "@/lib/supabase";
import { currentUser } from "@/lib/user-session";
import { DEFAULT_LANG, isLang } from "@/lib/i18n/config";
import {
    evaluateCouponRule,
    FALLBACK_COUPONS,
    FALLBACK_EVENTS,
    FALLBACK_PILGRIMAGE,
    FALLBACK_SERVICES,
    type CouponRule
} from "@/lib/marketplace-data";
import { FALLBACK_ONLINE_PUJAS } from "@/lib/online-puja-data";

const SERVICE_CHARGE_RATE = 0.05;
const PRODUCT_DELIVERY_THRESHOLD_PAISE = 99900;
const PRODUCT_DELIVERY_FEE_PAISE = 4900;
const MAX_ITEM_PRICE_PAISE = 50_000_000;

type OrderItemKind = "service" | "product" | "event" | "pilgrimage";

type SanitizedItem = {
    id: string;
    kind: OrderItemKind;
    name: string;
    subtitle?: string;
    pricePaise: number;
    qty: number;
    href?: string;
};

type CouponRow = {
    code: string;
    discount_type: "percent" | "flat";
    discount_value: number;
    min_order_paise: number;
    max_discount_paise: number | null;
    active: boolean;
    expires_at: string | null;
};

const text = (value: unknown, max: number): string => {
    const s = typeof value === "string" ? value.trim() : "";
    return s.length <= max ? s : "";
};

const isOrderItemKind = (value: unknown): value is OrderItemKind =>
    value === "service" || value === "product" || value === "event" || value === "pilgrimage";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DB_PRICE_TABLES = [
    "service_catalog",
    "online_puja_packages",
    "pandit_listings",
    "events",
    "pilgrimage_packages"
] as const;

async function lookupDbPrice(id: string): Promise<number | undefined> {
    if (!UUID_RE.test(id)) return undefined;
    for (const table of DB_PRICE_TABLES) {
        try {
            const rows = await selectRows<{ price_paise?: number }>(
                table,
                `select=price_paise&id=eq.${encodeURIComponent(id)}&limit=1`
            );
            const price = rows[0]?.price_paise;
            if (typeof price === "number" && Number.isInteger(price) && price >= 0) {
                return price;
            }
        } catch {
            // Table may not be migrated yet; keep checking remaining tables.
        }
    }
    return undefined;
}

const KNOWN_CATALOG_PRICES = new Map<string, number>([
    ...FALLBACK_SERVICES.map((s) => [s.id, s.pricePaise] as [string, number]),
    ...FALLBACK_EVENTS.map((e) => [e.id, e.pricePaise] as [string, number]),
    ...FALLBACK_PILGRIMAGE.map((p) => [p.id, p.pricePaise] as [string, number]),
    ...FALLBACK_ONLINE_PUJAS.map((o) => [o.id, o.pricePaise] as [string, number])
]);

async function loadCouponRule(code: string): Promise<CouponRule | null> {
    try {
        const rows = await selectRows<CouponRow>(
            "coupons",
            `code=eq.${encodeURIComponent(code)}&limit=1`
        );
        if (rows[0]) {
            const r = rows[0];
            return {
                code: r.code.toUpperCase(),
                discountType: r.discount_type,
                discountValue: r.discount_value,
                minOrderPaise: r.min_order_paise ?? 0,
                maxDiscountPaise: r.max_discount_paise ?? null,
                active: r.active,
                expiresAt: r.expires_at ?? null
            };
        }
    } catch {
        // Fall through to fallback coupons if table not yet migrated.
    }
    return FALLBACK_COUPONS.find((c) => c.code.toUpperCase() === code) ?? null;
}

export async function POST(request: Request) {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "login required" }, { status: 401 });

    let body: Record<string, unknown>;
    try {
        body = Object(await request.json());
    } catch {
        return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
    }

    const full_name = text(body.fullName, 150);
    const phone = text(body.phone, 20);
    const address = text(body.address, 500);
    const city = text(body.city, 100);
    const pincode = text(body.pincode, 12);
    const lang = isLang(body.lang) ? body.lang : DEFAULT_LANG;
    const rawCoupon = text(body.couponCode, 40).toUpperCase();

    if (!full_name || !/^\+?[0-9 ]{10,16}$/.test(phone) || !address || !city || !pincode) {
        return NextResponse.json({ error: "missing required delivery or contact details" }, { status: 400 });
    }

    if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 50) {
        return NextResponse.json({ error: "cart items required" }, { status: 400 });
    }

    const items: SanitizedItem[] = [];
    for (const raw of body.items) {
        if (!raw || typeof raw !== "object") {
            return NextResponse.json({ error: "invalid cart item" }, { status: 400 });
        }
        const entry = raw as Record<string, unknown>;
        const id = text(entry.id, 120);
        const name = text(entry.name, 200);
        const kind = entry.kind;
        const qty = typeof entry.qty === "number" && Number.isInteger(entry.qty) ? entry.qty : -1;
        const clientPrice =
            typeof entry.pricePaise === "number" && Number.isInteger(entry.pricePaise) ? entry.pricePaise : -1;

        if (!id || !name || !isOrderItemKind(kind) || qty < 1 || qty > 99) {
            return NextResponse.json({ error: "invalid cart item fields" }, { status: 400 });
        }

        // Cross-check authoritative DB or fallback price to prevent client tampering.
        const dbPrice = await lookupDbPrice(id);
        const catalogPrice = dbPrice !== undefined ? dbPrice : KNOWN_CATALOG_PRICES.get(id);
        const pricePaise = catalogPrice !== undefined ? catalogPrice : clientPrice;

        if (pricePaise < 0 || pricePaise > MAX_ITEM_PRICE_PAISE) {
            return NextResponse.json({ error: "invalid item price" }, { status: 400 });
        }

        items.push({
            id,
            kind,
            name,
            subtitle: typeof entry.subtitle === "string" ? text(entry.subtitle, 200) : undefined,
            pricePaise,
            qty,
            href: typeof entry.href === "string" ? text(entry.href, 200) : undefined
        });
    }

    // Recompute all monetary totals strictly server-side; never trust client totals.
    const subtotalPaise = items.reduce((sum, item) => sum + item.pricePaise * item.qty, 0);
    const serviceChargePaise = Math.round(subtotalPaise * SERVICE_CHARGE_RATE);
    const hasProduct = items.some((item) => item.kind === "product");
    const deliveryChargePaise =
        hasProduct && subtotalPaise < PRODUCT_DELIVERY_THRESHOLD_PAISE ? PRODUCT_DELIVERY_FEE_PAISE : 0;

    let discountPaise = 0;
    let appliedCoupon: string | null = null;
    if (rawCoupon) {
        const rule = await loadCouponRule(rawCoupon);
        const result = evaluateCouponRule(rule, subtotalPaise);
        if (result.valid) {
            discountPaise = result.discountPaise;
            appliedCoupon = rule?.code ?? rawCoupon;
        }
    }

    const totalPaise = Math.max(0, subtotalPaise + serviceChargePaise + deliveryChargePaise - discountPaise);

    let inserted: { id?: string } | undefined;
    try {
        inserted = await insertRowReturning<{ id?: string }>("orders", {
            user_id: user.id,
            full_name,
            phone,
            address,
            city,
            pincode,
            items,
            subtotal_paise: subtotalPaise,
            service_charge_paise: serviceChargePaise,
            delivery_charge_paise: deliveryChargePaise,
            discount_paise: discountPaise,
            total_paise: totalPaise,
            coupon_code: appliedCoupon,
            // Force unpaid status until a verified payment gateway callback confirms payment.
            payment_status: "unpaid",
            status: "requested",
            lang
        });
    } catch (error) {
        console.error("order save failed", error);
        return NextResponse.json({ error: "could not place order" }, { status: 502 });
    }

    return NextResponse.json(
        { ok: true, id: inserted?.id ?? null, totalPaise, discountPaise },
        { status: 201 }
    );
}
