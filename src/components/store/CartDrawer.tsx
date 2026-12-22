"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash, X } from "@phosphor-icons/react";
import type { CartItem } from "@/lib/constants";
import { formatRupiah } from "@/lib/format";
import { useCart } from "./CartProvider";

function CartItemRow({
  item,
  reduceMotion,
  onCloseDrawer,
  onUpdateQty,
  onRemove,
}: {
  item: CartItem;
  reduceMotion: boolean | null;
  onCloseDrawer: () => void;
  onUpdateQty: (productId: string, qty: number) => void;
  onRemove: (productId: string) => void;
}) {
  const maxReached = item.stock !== null && item.qty >= item.stock;
  return (
    <motion.li
      layout
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: 24 }}
      transition={{ duration: 0.2 }}
      className="rounded-2xl border border-zinc-200 bg-zinc-50/60 p-3.5"
    >
      <div className="flex items-start gap-3">
        {item.imageUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={item.imageUrl}
            alt={item.title}
            className="h-14 w-16 shrink-0 rounded-xl border border-zinc-200 bg-white object-cover"
          />
        ) : null}
        <div className="min-w-0 flex-1">
          <Link
            href={`/produk/${item.slug}`}
            onClick={onCloseDrawer}
            className="line-clamp-2 text-sm font-semibold text-zinc-900 hover:text-teal-700"
          >
            {item.title}
          </Link>
          <p className="mt-1 font-mono text-xs font-medium text-zinc-600 tabular-nums">
            {formatRupiah(item.price)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onRemove(item.productId)}
          className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
          aria-label={`Hapus ${item.title}`}
        >
          <Trash className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <div className="inline-flex items-center rounded-xl border border-zinc-200 bg-white">
          <button
            type="button"
            onClick={() => onUpdateQty(item.productId, item.qty - 1)}
            className="flex h-8 w-8 items-center justify-center rounded-l-xl text-zinc-600 hover:bg-zinc-100"
            aria-label="Kurangi jumlah"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="w-9 text-center font-mono text-xs font-semibold tabular-nums">
            {item.qty}
          </span>
          <button
            type="button"
            onClick={() => onUpdateQty(item.productId, item.qty + 1)}
            disabled={maxReached}
            className="flex h-8 w-8 items-center justify-center rounded-r-xl text-zinc-600 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Tambah jumlah"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
        <span className="font-mono text-sm font-bold text-zinc-900 tabular-nums">
          {formatRupiah(item.price * item.qty)}
        </span>
      </div>
      {item.stock !== null && (
        <p className="mt-1.5 text-[11px] text-zinc-500">Stok tersedia: {item.stock}</p>
      )}
    </motion.li>
  );
}

export function CartDrawer() {
  const { items, isOpen, closeDrawer, updateQty, removeItem, clearCart, subtotal, totalItems } =
    useCart();
  const [confirmClear, setConfirmClear] = useState(false);
  const reduceMotion = useReducedMotion();

  function handleClear() {
    if (!confirmClear) {
      setConfirmClear(true);
      window.setTimeout(() => setConfirmClear(false), 3000);
      return;
    }
    clearCart();
    setConfirmClear(false);
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.button
            type="button"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeDrawer}
            aria-label="Tutup panel keranjang"
            className="fixed inset-0 h-full w-full cursor-default bg-zinc-950/40 backdrop-blur-[2px]"
          />
          <motion.dialog
            open
            aria-label="Keranjang Belanja"
            initial={reduceMotion ? false : { x: "100%" }}
            animate={{ x: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { x: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 34 }}
            className="relative z-10 m-0 flex h-full w-full max-w-md flex-col border-0 bg-white p-0 text-inherit shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-teal-700" weight="bold" />
                <h2 className="text-base font-bold text-zinc-900">Keranjang ({totalItems})</h2>
              </div>
              <div className="flex items-center gap-2">
                {items.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClear}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                      confirmClear
                        ? "bg-rose-600 text-white"
                        : "text-zinc-500 hover:bg-rose-50 hover:text-rose-600"
                    }`}
                  >
                    {confirmClear ? "Yakin kosongkan?" : "Kosongkan"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeDrawer}
                  className="rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
                  aria-label="Tutup keranjang"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-400">
                    <ShoppingBag className="h-7 w-7" />
                  </span>
                  <p className="text-sm font-semibold text-zinc-900">Keranjang masih kosong</p>
                  <p className="mt-1 max-w-[240px] text-xs text-zinc-500">
                    Pilih satu atau beberapa produk digital untuk langsung checkout dengan QRIS.
                  </p>
                </div>
              ) : (
                <ul className="space-y-3">
                  <AnimatePresence initial={false}>
                    {items.map((item) => (
                      <CartItemRow
                        key={item.productId}
                        item={item}
                        reduceMotion={reduceMotion}
                        onCloseDrawer={closeDrawer}
                        onUpdateQty={updateQty}
                        onRemove={removeItem}
                      />
                    ))}
                  </AnimatePresence>
                </ul>
              )}
            </div>

            {items.length > 0 && (
              <div className="border-t border-zinc-200 bg-white p-5">
                <div className="mb-1 flex items-baseline justify-between">
                  <span className="text-sm font-medium text-zinc-600">Total Tagihan (Pas)</span>
                  <span className="font-mono text-lg font-bold text-zinc-900 tabular-nums">
                    {formatRupiah(subtotal)}
                  </span>
                </div>
                <p className="mb-4 text-[11px] text-emerald-700">
                  Tanpa kode unik atau biaya admin tambahan.
                </p>
                <Link
                  href="/checkout"
                  onClick={closeDrawer}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-800"
                >
                  <span>Lanjut Checkout</span>
                  <ArrowRight className="h-4 w-4" weight="bold" />
                </Link>
              </div>
            )}
          </motion.dialog>
        </div>
      )}
    </AnimatePresence>
  );
}
