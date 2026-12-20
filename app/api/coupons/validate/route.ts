import { NextResponse } from "next/server";
import { selectRows } from "@/lib/supabase";
import { evaluateCouponRule, FALLBACK_COUPONS, type CouponRule } from "@/lib/marketplace-data";

type CouponRow = {
    code: string;
    discount_type: "percent" | "flat";
    discount_value: number;
    min_order_paise: number;
    max_discount_paise: number | null;
    active: boolean;
    expires_at: string | null;
};

export async function POST(request: Request) {
    let body: Record<string, unknown>;
    try {
        body = Object(await request.json());
    } catch {
        return NextResponse.json({ valid: false, code: "", discountPaise: 0, message: "Invalid JSON." }, { status: 400 });
    }

    const code = typeof body.code === "string" ? body.code.trim().toUpperCase().slice(0, 40) : "";
    const rawSubtotal = typeof body.subtotalPaise === "number" ? body.subtotalPaise : 0;
    const subtotalPaise = Number.isFinite(rawSubtotal) && rawSubtotal >= 0 ? Math.round(rawSubtotal) : 0;

    if (!code) {
        return NextResponse.json({ valid: false, code: "", discountPaise: 0, message: "Please enter a coupon code." });
    }

    let rule: CouponRule | null = null;
    try {
        const rows = await selectRows<CouponRow>(
            "coupons",
            `code=eq.${encodeURIComponent(code)}&limit=1`
        );
        if (rows[0]) {
            const r = rows[0];
            rule = {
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
        // Fallback when coupons table is not yet seeded/migrated.
    }

    if (!rule) {
        rule = FALLBACK_COUPONS.find((c) => c.code.toUpperCase() === code) ?? null;
    }

    const result = evaluateCouponRule(rule, subtotalPaise);
    return NextResponse.json({
        valid: result.valid,
        code: result.valid ? (rule?.code ?? code) : code,
        discountPaise: result.discountPaise,
        message: result.message
    });
}
