"use client";

import { ChangeEvent, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Image as ImageIcon,
  Plus,
  Star,
  Trash,
  UploadSimple,
} from "@phosphor-icons/react";
import { MAX_GALLERY_IMAGES } from "@/lib/products";
import { ProductVideoEditor } from "./ProductVideoEditor";

interface UploadStat {
  originalBytes: number;
  finalBytes: number;
  compressed: boolean;
  mode: string;
}

function formatByteSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function summarizeUploadStats(stats: UploadStat[] | undefined): string | null {
  if (!Array.isArray(stats) || stats.length === 0) return null;
  const compressed = stats.filter((s) => s.compressed);
  if (compressed.length === 0) return "File sudah di bawah batas, disimpan utuh tanpa re-encode.";
  const totalOrig = compressed.reduce((sum, s) => sum + s.originalBytes, 0);
  const totalFinal = compressed.reduce((sum, s) => sum + s.finalBytes, 0);
  const label = compressed.length === 1 ? "1 gambar" : `${compressed.length} gambar`;
  return `${label} dikompresi otomatis: ${formatByteSize(totalOrig)} → ${formatByteSize(totalFinal)}.`;
}

export function ProductMediaEditor({
  imageUrl,
  galleryImages,
  catalogVideos,
  uploading,
  onThumbnailChange,
  onGalleryChange,
  onVideosChange,
  onUploadChange,
  onError,
}: {
  imageUrl: string;
  galleryImages: string[];
  catalogVideos: string[];
  uploading: boolean;
  onThumbnailChange: (next: string) => void;
  onGalleryChange: (next: string[]) => void;
  onVideosChange: (next: string[]) => void;
  onUploadChange: (busy: boolean) => void;
  onError: (message: string | null) => void;
}) {
  const [catalogUrlInput, setCatalogUrlInput] = useState("");
  const [compressNote, setCompressNote] = useState<string | null>(null);

  async function handleThumbnailUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    onUploadChange(true);
    onError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) return onError(json.error || "Gagal upload thumbnail.");
      setCompressNote(summarizeUploadStats(json.stats));
      onThumbnailChange(json.url);
    } catch {
      onError("Upload thumbnail gagal. Coba lagi.");
    } finally {
      onUploadChange(false);
      e.target.value = "";
    }
  }

  async function handleGalleryUpload(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const remainingSlots = MAX_GALLERY_IMAGES - galleryImages.length;
    if (remainingSlots <= 0) {
      onError(`Maksimal ${MAX_GALLERY_IMAGES} gambar katalog per produk.`);
      e.target.value = "";
      return;
    }

    onUploadChange(true);
    onError(null);
    try {
      const fd = new FormData();
      for (const file of files.slice(0, remainingSlots)) {
        fd.append("files", file);
      }
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) return onError(json.error || "Gagal upload gambar katalog.");
      setCompressNote(summarizeUploadStats(json.stats));
      const added: string[] = Array.isArray(json.urls) ? json.urls : [json.url];
      const merged = Array.from(new Set([...galleryImages, ...added])).slice(
        0,
        MAX_GALLERY_IMAGES
      );
      onGalleryChange(merged);
    } catch {
      onError("Upload gambar katalog gagal. Coba lagi.");
    } finally {
      onUploadChange(false);
      e.target.value = "";
    }
  }

  function handleAddCatalogUrl() {
    const trimmed = catalogUrlInput.trim();
    if (!trimmed) return;
    if (galleryImages.length >= MAX_GALLERY_IMAGES) {
      onError(`Maksimal ${MAX_GALLERY_IMAGES} gambar katalog per produk.`);
      return;
    }
    if (galleryImages.includes(trimmed)) {
      setCatalogUrlInput("");
      return;
    }
    onError(null);
    onGalleryChange([...galleryImages, trimmed]);
    setCatalogUrlInput("");
  }

  function moveCatalogImage(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= galleryImages.length) return;
    const copy = [...galleryImages];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onGalleryChange(copy);
  }

  function promoteToThumbnail(url: string) {
    const nextGallery = galleryImages.filter((item) => item !== url);
    if (imageUrl && imageUrl !== url && !nextGallery.includes(imageUrl)) {
      nextGallery.unshift(imageUrl);
    }
    onThumbnailChange(url);
    onGalleryChange(nextGallery.slice(0, MAX_GALLERY_IMAGES));
  }

  return (
    <div className="space-y-4 rounded-2xl border border-zinc-200 bg-zinc-50/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-zinc-700">
          <ImageIcon className="h-4 w-4 text-teal-700" weight="bold" />
          <span>Media Produk (Thumbnail &amp; Katalog)</span>
        </div>
        <span className="text-[11px] font-medium text-zinc-500">
          Otomatis kompres: gambar maks. 300 KB · video maks. 2 MB
        </span>
      </div>

      {compressNote && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-medium text-emerald-800">
          {compressNote}
        </p>
      )}

      {/* Thumbnail section */}
      <div className="space-y-2 rounded-xl border border-zinc-200 bg-white p-3.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="productImageUrl" className="text-xs font-semibold text-zinc-800">
            Gambar Thumbnail Utama
          </label>
          {imageUrl && (
            <button
              type="button"
              onClick={() => onThumbnailChange("")}
              className="text-[11px] font-semibold text-rose-600 hover:underline"
            >
              Hapus
            </button>
          )}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100">
            {imageUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={imageUrl} alt="Preview thumbnail" className="h-full w-full object-cover" />
            ) : (
              <span className="text-[10px] font-medium text-zinc-400">Belum ada</span>
            )}
          </div>
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <input
              id="productImageUrl"
              type="text"
              value={imageUrl}
              onChange={(e) => onThumbnailChange(e.target.value)}
              placeholder="/catalog/... atau https://... atau upload"
              className="min-w-[180px] flex-1 rounded-xl border border-zinc-200 px-3 py-2 text-xs focus:border-teal-600 focus:outline-none"
            />
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-teal-700 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100">
              <UploadSimple className="h-3.5 w-3.5" weight="bold" />
              <span>{uploading ? "Uploading..." : "Upload Thumb"}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleThumbnailUpload}
                className="hidden"
                disabled={uploading}
              />
            </label>
          </div>
        </div>
      </div>

      {/* Catalog Gallery section */}
      <div className="space-y-3 rounded-xl border border-zinc-200 bg-white p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="catalogUrlInput" className="text-xs font-semibold text-zinc-800">
            Gambar Katalog / Galeri ({galleryImages.length}/{MAX_GALLERY_IMAGES})
          </label>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-100">
            <UploadSimple className="h-3.5 w-3.5" weight="bold" />
            <span>{uploading ? "Uploading..." : "Upload Banyak"}</span>
            <input
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleGalleryUpload}
              className="hidden"
              disabled={uploading || galleryImages.length >= MAX_GALLERY_IMAGES}
            />
          </label>
        </div>

        <div className="flex gap-2">
          <input
            id="catalogUrlInput"
            type="text"
            value={catalogUrlInput}
            onChange={(e) => setCatalogUrlInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddCatalogUrl();
              }
            }}
            placeholder="Tempel URL gambar katalog lalu klik Tambah"
            className="flex-1 rounded-xl border border-zinc-200 px-3 py-2 text-xs focus:border-teal-600 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleAddCatalogUrl}
            disabled={galleryImages.length >= MAX_GALLERY_IMAGES || !catalogUrlInput.trim()}
            className="inline-flex items-center gap-1 rounded-xl bg-zinc-900 px-3 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" weight="bold" />
            Tambah
          </button>
        </div>

        {galleryImages.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-200 px-3 py-4 text-center text-xs text-zinc-400">
            Belum ada gambar katalog tambahan. Tambahkan beberapa screenshot agar galeri produk lebih lengkap.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {galleryImages.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                className="overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50"
              >
                <div className="relative aspect-[4/3] bg-zinc-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={url}
                    alt={`Katalog ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute left-1.5 top-1.5 rounded bg-zinc-950/75 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                    #{idx + 1}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-1 p-1.5">
                  <div className="inline-flex items-center gap-0.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveCatalogImage(idx, -1)}
                      aria-label={`Geser kiri katalog ${idx + 1}`}
                      className="rounded p-1 text-zinc-500 hover:bg-zinc-200 disabled:opacity-30"
                    >
                      <ArrowLeft className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === galleryImages.length - 1}
                      onClick={() => moveCatalogImage(idx, 1)}
                      aria-label={`Geser kanan katalog ${idx + 1}`}
                      className="rounded p-1 text-zinc-500 hover:bg-zinc-200 disabled:opacity-30"
                    >
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="inline-flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => promoteToThumbnail(url)}
                      aria-label={`Jadikan katalog ${idx + 1} sebagai thumbnail`}
                      title="Jadikan thumbnail"
                      className="rounded p-1 text-amber-600 hover:bg-amber-50"
                    >
                      <Star className="h-3 w-3" weight="fill" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onGalleryChange(galleryImages.filter((_, i) => i !== idx))
                      }
                      aria-label={`Hapus katalog ${idx + 1}`}
                      className="rounded p-1 text-rose-500 hover:bg-rose-50"
                    >
                      <Trash className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ProductVideoEditor
        catalogVideos={catalogVideos}
        uploading={uploading}
        onVideosChange={onVideosChange}
        onUploadChange={onUploadChange}
        onError={onError}
      />
    </div>
  );
}
