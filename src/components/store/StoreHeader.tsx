"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ShoppingBag, Storefront } from "@phosphor-icons/react";
import { useCart } from "./CartProvider";

export function StoreHeader({
  storeName,
  announcementText,
}: {
  storeName: string;
  announcementText?: string;
}) {
  const { totalItems, hydrated, openDrawer } = useCart();
  const reduceMotion = useReducedMotion();

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-[#faf9f6]/92 backdrop-blur-md">
      {announcementText && (
        <div className="bg-teal-900 px-4 py-1.5 text-center text-xs font-medium text-teal-50">
          {announcementText}
        </div>
      )}
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="group inline-flex items-center gap-2.5 font-extrabold tracking-tight text-zinc-900"
        >
          <motion.span
            whileHover={reduceMotion ? undefined : { rotate: -6, scale: 1.05 }}
            transition={{ type: "spring", stiffness: 400, damping: 20 }}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white shadow-xs"
          >
            <Storefront className="h-5 w-5" weight="bold" />
          </motion.span>
          <span className="text-lg transition-colors group-hover:text-teal-800">
            {storeName}
          </span>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/"
            className="hidden rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-200/60 hover:text-zinc-900 sm:inline-flex"
          >
            Katalog
          </Link>
          <motion.button
            type="button"
            whileTap={reduceMotion ? undefined : { scale: 0.96 }}
            onClick={openDrawer}
            className="relative inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-sm font-semibold text-zinc-900 shadow-xs transition-colors hover:border-teal-600/50 hover:bg-teal-50/40"
            aria-label="Buka keranjang belanja"
          >
            <ShoppingBag className="h-4 w-4 text-teal-700" weight="bold" />
            <span className="hidden sm:inline">Keranjang</span>
            <AnimatePresence mode="popLayout" initial={false}>
              {hydrated && totalItems > 0 && (
                <motion.span
                  key={totalItems}
                  initial={reduceMotion ? false : { scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.5, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 520, damping: 22 }}
                  className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-teal-700 px-1.5 text-[11px] font-bold text-white tabular-nums"
                >
                  {totalItems}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </nav>
      </div>
    </header>
  );
}
