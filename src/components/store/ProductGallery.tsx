"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  CaretLeft,
  CaretRight,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  PlayCircle,
  X,
} from "@phosphor-icons/react";
import type { ProductMediaItem } from "@/lib/products";
import { ProductArtwork } from "./ProductArtwork";
import { ProductVideoPlayer } from "./ProductVideoPlayer";

function GalleryLightbox({
  items,
  title,
  index,
  onClose,
  onSelect,
}: {
  items: ProductMediaItem[];
  title: string;
  index: number;
  onClose: () => void;
  onSelect: (next: number) => void;
}) {
  const [zoomed, setZoomed] = useState(false);
  const current = items[index];
  const isVideo = current.kind === "video";
  const canNavigate = items.length > 1;

  const goPrev = useCallback(() => {
    setZoomed(false);
    onSelect((index - 1 + items.length) % items.length);
  }, [index, items.length, onSelect]);

  const goNext = useCallback(() => {
    setZoomed(false);
    onSelect((index + 1) % items.length);
  }, [index, items.length, onSelect]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (canNavigate && e.key === "ArrowLeft") goPrev();
      if (canNavigate && e.key === "ArrowRight") goNext();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canNavigate, goNext, goPrev, onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.button
        type="button"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        aria-label="Tutup pratinjau layar penuh"
        className="fixed inset-0 h-full w-full cursor-default bg-zinc-950/88 backdrop-blur-xs"
      />
      <motion.dialog
        open
        aria-label={`Pratinjau ${title}`}
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.2 }}
        className="relative z-10 m-0 flex max-h-[92vh] w-full max-w-5xl flex-col gap-3 rounded-2xl border-0 bg-transparent p-0 text-white"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              {current.label}
            </span>
            <span className="font-mono text-xs text-zinc-300 tabular-nums">
              {index + 1} / {items.length}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {!isVideo && (
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                aria-label={zoomed ? "Perkecil gambar" : "Perbesar gambar"}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white hover:bg-white/25"
              >
                {zoomed ? (
                  <MagnifyingGlassMinus className="h-4 w-4" weight="bold" />
                ) : (
                  <MagnifyingGlassPlus className="h-4 w-4" weight="bold" />
                )}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup lightbox"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white hover:bg-white/25"
            >
              <X className="h-4 w-4" weight="bold" />
            </button>
          </div>
        </div>

        <div className="relative flex items-center justify-center overflow-auto rounded-2xl bg-zinc-900/95 p-2 sm:p-4">
          {canNavigate && (
            <button
              type="button"
              onClick={goPrev}
              aria-label="Media sebelumnya"
              className="absolute left-3 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full bg-zinc-950/75 text-white hover:bg-zinc-950"
            >
              <CaretLeft className="h-5 w-5" weight="bold" />
            </button>
          )}
          {isVideo ? (
            <div className="aspect-[4/3] w-full max-w-3xl overflow-hidden rounded-xl">
              <ProductVideoPlayer item={current} title={title} className="h-full w-full" />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setZoomed((z) => !z)}
              aria-label={zoomed ? "Perkecil gambar" : "Perbesar gambar"}
              className="flex items-center justify-center rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={current.url}
                alt={`${title} - ${current.label}`}
                className={`max-h-[72vh] rounded-xl object-contain transition-transform duration-200 ${
                  zoomed ? "scale-150 cursor-zoom-out" : "scale-100 cursor-zoom-in"
                }`}
              />
            </button>
          )}
          {canNavigate && (
            <button
              type="button"
              onClick={goNext}
              aria-label="Media berikutnya"
              className="absolute right-3 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full bg-zinc-950/75 text-white hover:bg-zinc-950"
            >
              <CaretRight className="h-5 w-5" weight="bold" />
            </button>
          )}
        </div>
      </motion.dialog>
    </div>
  );
}

function MediaStripTile({
  item,
  isActive,
  layoutIdPrefix,
  onClick,
}: {
  item: ProductMediaItem;
  isActive: boolean;
  layoutIdPrefix: string;
  onClick: () => void;
}) {
  const thumbSrc = item.kind === "video" ? item.posterUrl : item.url;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Tampilkan ${item.label}`}
      aria-pressed={isActive}
      className="relative overflow-hidden rounded-xl bg-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
    >
      <div className="relative aspect-[4/3] w-full">
        {thumbSrc ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={thumbSrc}
            alt={item.label}
            className={`h-full w-full object-cover transition-opacity ${
              isActive ? "opacity-100" : "opacity-65 hover:opacity-95"
            }`}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-zinc-800 text-zinc-200">
            <PlayCircle className="h-7 w-7" weight="fill" />
          </div>
        )}
        {item.kind === "video" && (
          <span className="absolute inset-0 flex items-center justify-center bg-zinc-950/35">
            <PlayCircle className="h-7 w-7 text-white drop-shadow-sm" weight="fill" />
          </span>
        )}
      </div>
      <span className="absolute bottom-1 left-1 right-1 truncate rounded bg-zinc-950/70 px-1 py-0.5 text-center text-[9px] font-bold text-white">
        {item.label}
      </span>
      {isActive && (
        <motion.span
          layoutId={`${layoutIdPrefix}-active-ring`}
          transition={{ type: "spring", stiffness: 450, damping: 32 }}
          className="pointer-events-none absolute inset-0 rounded-xl ring-2 ring-inset ring-teal-700"
        />
      )}
    </button>
  );
}

export function ProductGallery({
  title,
  items,
  categorySlug,
  categoryName,
  layoutIdPrefix = "gallery",
}: {
  title: string;
  items: ProductMediaItem[];
  categorySlug?: string | null;
  categoryName?: string | null;
  layoutIdPrefix?: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const reduceMotion = useReducedMotion();

  if (items.length === 0) {
    return (
      <div className="overflow-hidden rounded-2xl border border-zinc-100">
        <ProductArtwork
          title={title}
          categorySlug={categorySlug}
          categoryName={categoryName}
          className="aspect-[4/3]"
        />
      </div>
    );
  }

  const safeIndex = Math.min(activeIndex, items.length - 1);
  const current = items[safeIndex];
  const isVideo = current.kind === "video";
  const hasMultiple = items.length > 1;

  return (
    <div className="space-y-3">
      <div className="group relative overflow-hidden rounded-2xl border border-zinc-200/80 bg-zinc-950">
        {isVideo ? (
          <div className="relative aspect-[4/3] w-full overflow-hidden">
            <ProductVideoPlayer item={current} title={title} className="h-full w-full" />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-label={`Perbesar ${current.label} produk ${title}`}
            className="block w-full cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-zinc-100">
              <AnimatePresence mode="wait" initial={false}>
                <motion.img
                  key={current.url}
                  src={current.url}
                  alt={`${title} - ${current.label}`}
                  initial={reduceMotion ? false : { opacity: 0, scale: 1.02 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.99 }}
                  transition={{ duration: 0.22 }}
                  className="h-full w-full object-cover"
                />
              </AnimatePresence>
            </div>
          </button>
        )}

        <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold shadow-xs backdrop-blur-xs ${
              current.kind === "thumbnail"
                ? "bg-teal-700/90 text-white"
                : current.kind === "video"
                ? "bg-rose-600/90 text-white"
                : "bg-zinc-900/80 text-white"
            }`}
          >
            {current.kind === "video" && <PlayCircle className="h-3.5 w-3.5" weight="fill" />}
            {current.label}
          </span>
          {hasMultiple && (
            <span className="rounded-full bg-white/90 px-2 py-1 font-mono text-[11px] font-bold text-zinc-800 shadow-xs tabular-nums">
              {safeIndex + 1}/{items.length}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          aria-label="Buka pratinjau layar penuh"
          className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-zinc-950/75 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-zinc-950"
        >
          <MagnifyingGlassPlus className="h-3.5 w-3.5" weight="bold" />
          <span>Perbesar</span>
        </button>

        {hasMultiple && (
          <>
            <button
              type="button"
              onClick={() => setActiveIndex((p) => (p - 1 + items.length) % items.length)}
              aria-label="Media sebelumnya"
              className="absolute left-2.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-zinc-200 bg-white/92 text-zinc-800 shadow-sm transition-transform hover:scale-105 hover:bg-white"
            >
              <CaretLeft className="h-4 w-4" weight="bold" />
            </button>
            <button
              type="button"
              onClick={() => setActiveIndex((p) => (p + 1) % items.length)}
              aria-label="Media berikutnya"
              className="absolute right-2.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-zinc-200 bg-white/92 text-zinc-800 shadow-sm transition-transform hover:scale-105 hover:bg-white"
            >
              <CaretRight className="h-4 w-4" weight="bold" />
            </button>
          </>
        )}
      </div>

      {hasMultiple && (
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
          {items.map((item, idx) => (
            <MediaStripTile
              key={`${item.kind}-${item.url}`}
              item={item}
              isActive={idx === safeIndex}
              layoutIdPrefix={layoutIdPrefix}
              onClick={() => setActiveIndex(idx)}
            />
          ))}
        </div>
      )}

      <AnimatePresence>
        {lightboxOpen && (
          <GalleryLightbox
            items={items}
            title={title}
            index={safeIndex}
            onClose={() => setLightboxOpen(false)}
            onSelect={setActiveIndex}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
