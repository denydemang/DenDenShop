"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Minus, Plus, ShoppingBag } from "@phosphor-icons/react";
import type { PublicProduct } from "@/lib/constants";
import { useCart } from "./CartProvider";

export function ProductDetailActions({ product }: { product: PublicProduct }) {
  const router = useRouter();
  const { addItem, openDrawer } = useCart();
  const [qty, setQty] = useState(1);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  const outOfStock = product.stock !== null && product.stock <= 0;
  const maxQty = product.stock === null ? 99 : Math.max(1, Math.min(99, product.stock));

  function tryAddProduct(fallbackMessage: string): boolean {
    const res = addItem(
      {
        productId: product.id,
        slug: product.slug,
        title: product.title,
        price: product.price,
        imageUrl: product.imageUrl,
        stock: product.stock,
      },
      qty
    );
    if (!res.ok) {
      setFeedback(res.message || fallbackMessage);
      return false;
    }
    setFeedback(null);
    return true;
  }

  function handleAddToCart() {
    if (!tryAddProduct("Gagal menambahkan produk.")) return;
    setAdded(true);
    openDrawer();
    setTimeout(() => setAdded(false), 1500);
  }

  function handleBuyNow() {
    if (!tryAddProduct("Stok tidak mencukupi.")) return;
    router.push("/checkout");
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="text-sm font-medium text-zinc-600">Jumlah</span>
        <div className="inline-flex items-center rounded-xl border border-zinc-200 bg-white">
          <button
            type="button"
            disabled={outOfStock || qty <= 1}
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            className="flex h-10 w-10 items-center justify-center rounded-l-xl text-zinc-700 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Kurangi jumlah"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="w-11 text-center font-mono text-sm font-bold tabular-nums">
            {qty}
          </span>
          <button
            type="button"
            disabled={outOfStock || qty >= maxQty}
            onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
            className="flex h-10 w-10 items-center justify-center rounded-r-xl text-zinc-700 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Tambah jumlah"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
        {product.stock !== null && (
          <span className="text-xs text-zinc-500">
            {outOfStock ? "Stok habis" : `Tersedia ${product.stock}`}
          </span>
        )}
      </div>

      {feedback && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-800">
          {feedback}
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          disabled={outOfStock}
          onClick={handleBuyNow}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-zinc-300"
        >
          <span>{outOfStock ? "Stok Habis" : "Beli Sekarang"}</span>
          {!outOfStock && <ArrowRight className="h-4 w-4" weight="bold" />}
        </button>

        <button
          type="button"
          disabled={outOfStock}
          onClick={handleAddToCart}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-zinc-300 bg-white px-5 py-3.5 text-sm font-semibold text-zinc-900 transition-colors hover:border-teal-600 hover:bg-teal-50/40 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {added ? (
            <>
              <Check className="h-4 w-4 text-emerald-600" weight="bold" />
              Ditambahkan
            </>
          ) : (
            <>
              <ShoppingBag className="h-4 w-4" weight="bold" />
              Tambah ke Keranjang
            </>
          )}
        </button>
      </div>
    </div>
  );
}
