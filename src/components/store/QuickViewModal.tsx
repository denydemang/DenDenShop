"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowSquareOut, CheckCircle, Sparkle, X } from "@phosphor-icons/react";
import type { PublicProduct } from "@/lib/constants";
import { formatRupiah, getStockMeta } from "@/lib/format";
import { buildProductMediaList } from "@/lib/products";
import { ProductAdminContact } from "./ProductAdminContact";
import { ProductDetailActions } from "./ProductDetailActions";
import { ProductGallery } from "./ProductGallery";
import { ProductViewTracker } from "./ProductViewTracker";

export function QuickViewModal({
  product,
  storeName,
  adminWhatsapp,
  onClose,
  onViewCountChange,
}: {
  product: PublicProduct | null;
  storeName: string;
  adminWhatsapp: string;
  onClose: () => void;
  onViewCountChange?: (productId: string, nextCount: number) => void;
}) {
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!product) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [product, onClose]);

  return (
    <AnimatePresence>
      {product && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.button
            type="button"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            aria-label="Tutup pratinjau cepat"
            className="fixed inset-0 h-full w-full cursor-default bg-zinc-950/50 backdrop-blur-[2px]"
          />
          <motion.dialog
            open
            aria-label={`Pratinjau cepat ${product.title}`}
            initial={reduceMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: "spring", stiffness: 360, damping: 30 }}
            className="relative z-10 m-0 max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl border-0 bg-white p-5 text-inherit shadow-2xl sm:p-7"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup modal"
              className="absolute right-4 top-4 z-20 rounded-xl bg-zinc-100 p-2 text-zinc-600 transition-colors hover:bg-zinc-200 hover:text-zinc-900"
            >
              <X className="h-4 w-4" weight="bold" />
            </button>

            <QuickViewContent
              product={product}
              storeName={storeName}
              adminWhatsapp={adminWhatsapp}
              onClose={onClose}
              onViewCountChange={onViewCountChange}
            />
          </motion.dialog>
        </div>
      )}
    </AnimatePresence>
  );
}

function QuickViewContent({
  product,
  storeName,
  adminWhatsapp,
  onClose,
  onViewCountChange,
}: {
  product: PublicProduct;
  storeName: string;
  adminWhatsapp: string;
  onClose: () => void;
  onViewCountChange?: (productId: string, nextCount: number) => void;
}) {
  const media = buildProductMediaList(
    product.imageUrl,
    product.galleryImages,
    product.catalogVideos
  );
  const stockMeta = getStockMeta(product.stock);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-6">
        <ProductGallery
          title={product.title}
          items={media}
          categorySlug={product.category?.slug}
          categoryName={product.category?.name}
          layoutIdPrefix={`qv-${product.id}`}
        />
      </div>

      <div className="flex flex-col pr-6 lg:col-span-6 lg:pr-8">
        <div className="flex flex-wrap items-center gap-2">
          {product.category && (
            <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-semibold text-zinc-700">
              {product.category.name}
            </span>
          )}
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              stockMeta.tone === "out"
                ? "bg-rose-50 text-rose-700"
                : stockMeta.tone === "low"
                ? "bg-amber-50 text-amber-800"
                : "bg-emerald-50 text-emerald-700"
            }`}
          >
            {stockMeta.label}
          </span>
          {product.isFeatured && (
            <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
              <Sparkle className="h-3 w-3" weight="fill" />
              Unggulan
            </span>
          )}
          <ProductViewTracker
            productId={product.id}
            initialViewCount={product.viewCount}
            hidden
            onCountChange={onViewCountChange}
          />
        </div>

        <h2 className="mt-3 text-xl font-extrabold tracking-tight text-zinc-900 sm:text-2xl">
          {product.title}
        </h2>
        <p className="mt-2 font-mono text-2xl font-extrabold text-teal-800 tabular-nums">
          {formatRupiah(product.price)}
        </p>

        <p className="mt-3 line-clamp-5 whitespace-pre-line text-sm leading-relaxed text-zinc-600">
          {product.description}
        </p>

        {product.deliveryInfo && (
          <div className="mt-4 flex items-start gap-2 rounded-2xl border border-teal-100 bg-teal-50/70 p-3 text-xs text-teal-900">
            <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" weight="fill" />
            <span>{product.deliveryInfo}</span>
          </div>
        )}

        <div className="mt-auto space-y-3 pt-5">
          <ProductDetailActions product={product} />
          <ProductAdminContact
            storeName={storeName}
            adminWhatsapp={adminWhatsapp}
            productTitle={product.title}
            price={product.price}
            stock={product.stock}
            slug={product.slug}
            compact
          />
          <Link
            href={`/produk/${product.slug}`}
            onClick={onClose}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-teal-700 hover:bg-teal-50"
          >
            <span>Buka Halaman Produk Lengkap</span>
            <ArrowSquareOut className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
