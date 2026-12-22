"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import type { CartItem } from "@/lib/constants";

const STORAGE_KEY = "dendenshop_cart_v1";

interface AddItemInput {
  productId: string;
  slug: string;
  title: string;
  price: number;
  imageUrl: string | null;
  stock: number | null;
}

interface CartContextValue {
  items: CartItem[];
  hydrated: boolean;
  isOpen: boolean;
  totalItems: number;
  subtotal: number;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (item: AddItemInput, qty?: number) => { ok: boolean; message?: string };
  updateQty: (productId: string, qty: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function subscribeStorage(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  return () => window.removeEventListener("storage", onStoreChange);
}
const getClientHydrated = () => true;
const getServerHydrated = () => false;

function readStoredCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function upsertCartItem(
  prev: CartItem[],
  input: AddItemInput,
  qty: number
): { next: CartItem[]; ok: boolean; message?: string } {
  const maxQty = input.stock === null ? 99 : Math.min(99, input.stock);
  const existing = prev.find((i) => i.productId === input.productId);
  const nextQty = (existing?.qty ?? 0) + qty;

  if (existing && nextQty > maxQty) {
    return {
      ok: false,
      message:
        input.stock === null
          ? "Maksimal 99 item per produk."
          : `Stok tersisa hanya ${input.stock}.`,
      next: prev.map((i) =>
        i.productId === input.productId
          ? { ...i, ...input, qty: maxQty }
          : i
      ),
    };
  }

  const finalQty = Math.min(Math.max(1, nextQty), maxQty);
  const updatedItem: CartItem = { ...input, qty: finalQty };

  if (existing) {
    return {
      ok: true,
      next: prev.map((i) => (i.productId === input.productId ? updatedItem : i)),
    };
  }
  return { ok: true, next: [...prev, updatedItem] };
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const hydrated = useSyncExternalStore(
    subscribeStorage,
    getClientHydrated,
    getServerHydrated
  );
  const [items, setItems] = useState<CartItem[]>(() => readStoredCart());
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Storage quota exceeded
    }
  }, [items, hydrated]);

  const openDrawer = useCallback(() => setIsOpen(true), []);
  const closeDrawer = useCallback(() => setIsOpen(false), []);

  const addItem = useCallback((input: AddItemInput, qty = 1) => {
    if (input.stock !== null && input.stock <= 0) {
      return { ok: false, message: "Stok produk ini sedang habis." };
    }
    let result: { ok: boolean; message?: string } = { ok: true };
    setItems((prev) => {
      const updated = upsertCartItem(prev, input, qty);
      result = { ok: updated.ok, message: updated.message };
      return updated.next;
    });
    return result;
  }, []);

  const updateQty = useCallback((productId: string, qty: number) => {
    setItems((prev) => {
      if (qty <= 0) return prev.filter((i) => i.productId !== productId);
      return prev.map((i) => {
        if (i.productId !== productId) return i;
        const maxQty = i.stock === null ? 99 : Math.max(1, Math.min(99, i.stock));
        return { ...i, qty: Math.min(qty, maxQty) };
      });
    });
  }, []);

  const removeItem = useCallback((productId: string) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.qty, 0),
    [items]
  );
  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.qty, 0),
    [items]
  );

  const value = {
    items,
    hydrated,
    isOpen,
    totalItems,
    subtotal,
    openDrawer,
    closeDrawer,
    addItem,
    updateQty,
    removeItem,
    clearCart,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart harus digunakan di dalam CartProvider.");
  }
  return ctx;
}
