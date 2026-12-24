"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  Check,
  Eye,
  Images,
  PlayCircle,
  Plus,
  Sparkle,
  WhatsappLogo,
} from "@phosphor-icons/react";
import type { PublicProduct } from "@/lib/constants";
import { formatRupiah, formatViewCount, getStockMeta } from "@/lib/format";
import { buildProductMediaList } from "@/lib/products";
import { buildProductInquiryUrl } from "@/lib/whatsapp";
import { ProductArtwork } from "./ProductArtwork";

export function ProductCard({
  product,
  storeName,
  adminWhatsapp,
  justAdded,
  onAdd,
  onQuickView,
}: {
  product: PublicProduct;
  storeName: string;
  adminWhatsapp: string;
  justAdded: boolean;
  onAdd: (product: PublicProduct) => void;
  onQuickView: (product: PublicProduct) => void;
}) {
  const reduceMotion = useReducedMotion();
  const media = buildProductMediaList(product.imageUrl, product.galleryImages);
  const videoCount = product.catalogVideos?.length ?? 0;
  const [previewIndex, setPreviewIndex] = useState(0);
  const stockMeta = getStockMeta(product.stock);
  const safeIndex = Math.min(previewIndex, Math.max(0, media.length - 1));
  const activeMedia = media[safeIndex];

  function handleAskAdmin() {
    const productUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/produk/${product.slug}`
        : undefined;
    const url = buildProductInquiryUrl({
      storeName,
      adminWhatsapp,
      productTitle: product.title,
      price: product.price,
      stock: product.stock,
      productUrl,
      topic: stockMeta.available ? "Tanya detail produk" : "Tanya jadwal restock",
    });
    window.open(url, "_blank", "noopener,noreferrer");
  }

  return (
    <motion.article
      layout
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      whileHover={reduceMotion ? undefined : { y: -4 }}
      transition={{ type: "spring", stiffness: 320, damping: 28 }}
      onMouseEnter={() => {
        if (media.length > 1) setPreviewIndex(1);
      }}
      onMouseLeave={() => setPreviewIndex(0)}
      className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200/90 bg-white shadow-xs transition-shadow hover:border-zinc-300 hover:shadow-lg"
    >
      <div className="relative overflow-hidden bg-zinc-100">
        <Link href={`/produk/${product.slug}`} className="block overflow-hidden">
          {activeMedia ? (
            <div className="relative aspect-[4/3] w-full overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeMedia.url}
                alt={`${product.title} - ${activeMedia.label}`}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </div>
          ) : (
            <ProductArtwork
              title={product.title}
              imageUrl={null}
              categorySlug={product.category?.slug}
              categoryName={product.category?.name}
            />
          )}
        </Link>

        {(media.length > 1 || videoCount > 0) && (
          <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-1.5">
            {media.length > 1 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-zinc-950/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
                <Images className="h-3.5 w-3.5" weight="bold" />
                <span>{media.length} foto</span>
              </span>
            )}
            {videoCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-600/90 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
                <PlayCircle className="h-3.5 w-3.5" weight="fill" />
                <span>{videoCount > 1 ? `${videoCount} video` : "Video"}</span>
              </span>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={() => onQuickView(product)}
          aria-label={`Pratinjau cepat ${product.title}`}
          className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-zinc-200/90 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-zinc-900 shadow-xs transition-all hover:border-teal-700 hover:bg-teal-700 hover:text-white"
        >
          <Eye className="h-3.5 w-3.5" weight="bold" />
          <span>Lihat</span>
        </button>

        {media.length > 1 && (
          <div className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-zinc-950/55 px-2 py-1 backdrop-blur-xs">
            {media.map((item, idx) => (
              <button
                key={item.url}
                type="button"
                aria-label={`Preview ${item.label}`}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setPreviewIndex(idx);
                }}
                className={`h-1.5 rounded-full transition-all ${
                  idx === safeIndex ? "w-4 bg-white" : "w-1.5 bg-white/55 hover:bg-white/85"
                }`}
              />
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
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
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700">
              <Sparkle className="h-3 w-3" weight="fill" />
              Unggulan
            </span>
          )}
          <span
            title={`${product.viewCount.toLocaleString("id-ID")} pengunjung unik`}
            className="ml-auto inline-flex items-center gap-1 font-mono text-[11px] font-medium text-zinc-500 tabular-nums"
          >
            <Eye className="h-3 w-3 shrink-0" weight="bold" />
            <span>{formatViewCount(product.viewCount)}</span>
          </span>
        </div>

        <Link href={`/produk/${product.slug}`}>
          <h3 className="line-clamp-2 text-base font-bold leading-snug text-zinc-900 transition-colors group-hover:text-teal-700">
            {product.title}
          </h3>
        </Link>

        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-500">
          {product.description}
        </p>

        <div className="mt-auto space-y-2.5 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-lg font-bold tracking-tight text-zinc-900 tabular-nums whitespace-nowrap">
              {formatRupiah(product.price)}
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleAskAdmin}
                aria-label={`Tanya admin tentang ${product.title}`}
                title={stockMeta.available ? "Tanya admin via WhatsApp" : "Tanya stok ke admin"}
                className="inline-flex items-center gap-1 rounded-xl border border-green-200 bg-green-50 px-2.5 py-2 text-xs font-semibold text-green-800 transition-colors hover:bg-green-100"
              >
                <WhatsappLogo className="h-3.5 w-3.5" weight="fill" />
                <span>{stockMeta.available ? "Tanya" : "Tanya Stok"}</span>
              </button>

              {stockMeta.available && (
                <motion.button
                  type="button"
                  whileTap={reduceMotion ? undefined : { scale: 0.94 }}
                  onClick={() => onAdd(product)}
                  className={`inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                    justAdded
                      ? "bg-emerald-600 text-white"
                      : "bg-teal-700 text-white hover:bg-teal-800"
                  }`}
                >
                  {justAdded ? (
                    <>
                      <Check className="h-3.5 w-3.5" weight="bold" />
                      <span>Ditambah</span>
                    </>
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5" weight="bold" />
                      <span>Beli</span>
                    </>
                  )}
                </motion.button>
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
