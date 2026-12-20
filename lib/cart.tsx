"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

const STORAGE_KEY = "sanatan_cart_v1";
const SERVICE_CHARGE_RATE = 0.05;
const PRODUCT_DELIVERY_THRESHOLD_PAISE = 99900;
const PRODUCT_DELIVERY_FEE_PAISE = 4900;

export type CartItemKind = "service" | "product" | "event" | "pilgrimage";

export type CartItem = {
    id: string;
    kind: CartItemKind;
    name: string;
    subtitle?: string;
    pricePaise: number;
    qty: number;
    href?: string;
};

type CartContextValue = {
    items: CartItem[];
    itemCount: number;
    subtotalPaise: number;
    serviceChargePaise: number;
    deliveryChargePaise: number;
    addItem: (item: CartItem) => void;
    removeItem: (id: string) => void;
    updateQty: (id: string, qty: number) => void;
    clearCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

const isValidKind = (value: unknown): value is CartItemKind =>
    value === "service" || value === "product" || value === "event" || value === "pilgrimage";

const sanitizeCartItem = (raw: unknown): CartItem | null => {
    if (!raw || typeof raw !== "object") return null;
    const item = raw as Record<string, unknown>;
    const id = typeof item.id === "string" ? item.id.trim() : "";
    const name = typeof item.name === "string" ? item.name.trim() : "";
    const pricePaise = typeof item.pricePaise === "number" && Number.isFinite(item.pricePaise) ? Math.max(0, Math.round(item.pricePaise)) : -1;
    const qty = typeof item.qty === "number" && Number.isFinite(item.qty) ? Math.max(1, Math.min(99, Math.round(item.qty))) : 1;
    if (!id || !name || !isValidKind(item.kind) || pricePaise < 0) return null;
    return {
        id,
        kind: item.kind,
        name,
        subtitle: typeof item.subtitle === "string" ? item.subtitle : undefined,
        pricePaise,
        qty,
        href: typeof item.href === "string" ? item.href : undefined
    };
};

export function CartProvider({ children }: { children: ReactNode }) {
    const [items, setItems] = useState<CartItem[]>([]);
    const [hydrated, setHydrated] = useState(false);

    useEffect(() => {
        try {
            const raw = window.localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed: unknown = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    setItems(parsed.map(sanitizeCartItem).filter((item): item is CartItem => item !== null));
                }
            }
        } catch {
            // Ignore malformed storage data
        } finally {
            setHydrated(true);
        }
    }, []);

    useEffect(() => {
        if (!hydrated) return;
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
        } catch {
            // Ignore storage quota or private-mode errors
        }
    }, [items, hydrated]);

    const addItem = useCallback((incoming: CartItem) => {
        const clean = sanitizeCartItem(incoming);
        if (!clean) return;
        setItems((prev) => {
            const existingIndex = prev.findIndex((entry) => entry.id === clean.id && entry.kind === clean.kind);
            if (existingIndex === -1) return [...prev, clean];
            return prev.map((entry, idx) =>
                idx === existingIndex ? { ...entry, qty: Math.min(99, entry.qty + clean.qty) } : entry
            );
        });
    }, []);

    const removeItem = useCallback((id: string) => {
        setItems((prev) => prev.filter((entry) => entry.id !== id));
    }, []);

    const updateQty = useCallback((id: string, qty: number) => {
        const normalized = Math.round(qty);
        if (normalized <= 0) {
            setItems((prev) => prev.filter((entry) => entry.id !== id));
            return;
        }
        setItems((prev) =>
            prev.map((entry) => (entry.id === id ? { ...entry, qty: Math.min(99, normalized) } : entry))
        );
    }, []);

    const clearCart = useCallback(() => {
        setItems([]);
    }, []);

    const value = useMemo<CartContextValue>(() => {
        const itemCount = items.reduce((sum, item) => sum + item.qty, 0);
        const subtotalPaise = items.reduce((sum, item) => sum + item.pricePaise * item.qty, 0);
        const serviceChargePaise = Math.round(subtotalPaise * SERVICE_CHARGE_RATE);
        const hasProduct = items.some((item) => item.kind === "product");
        const deliveryChargePaise =
            hasProduct && subtotalPaise < PRODUCT_DELIVERY_THRESHOLD_PAISE ? PRODUCT_DELIVERY_FEE_PAISE : 0;

        return {
            items,
            itemCount,
            subtotalPaise,
            serviceChargePaise,
            deliveryChargePaise,
            addItem,
            removeItem,
            updateQty,
            clearCart
        };
    }, [items, addItem, removeItem, updateQty, clearCart]);

    return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
    const context = useContext(CartContext);
    if (!context) throw new Error("useCart must be used within a CartProvider");
    return context;
}
