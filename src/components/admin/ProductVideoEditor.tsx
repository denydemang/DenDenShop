"use client";

import { ChangeEvent, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  Trash,
  UploadSimple,
  VideoCamera,
} from "@phosphor-icons/react";
import {
  UploadCancelledError,
  uploadFilesWithProgress,
  validateUploadFileSize,
  type UploadProgressState,
} from "@/lib/upload-client";
import {
  getVideoSourceInfo,
  isValidVideoUrl,
  MAX_CATALOG_VIDEOS,
} from "@/lib/videos";
import { UploadProgressBar } from "./UploadProgressBar";

export function ProductVideoEditor({
  catalogVideos,
  uploading,
  onVideosChange,
  onUploadChange,
  onError,
}: {
  catalogVideos: string[];
  uploading: boolean;
  onVideosChange: (next: string[]) => void;
  onUploadChange: (busy: boolean) => void;
  onError: (message: string | null) => void;
}) {
  const [urlInput, setUrlInput] = useState("");
  const [compressNote, setCompressNote] = useState<string | null>(null);
  const [progress, setProgress] = useState<UploadProgressState | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  function cancelUpload() {
    abortRef.current?.abort();
  }

  async function handleUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (catalogVideos.length >= MAX_CATALOG_VIDEOS) {
      onError(`Maksimal ${MAX_CATALOG_VIDEOS} video katalog per produk.`);
      e.target.value = "";
      return;
    }

    const validationError = validateUploadFileSize(file, "video");
    if (validationError) {
      onError(validationError);
      e.target.value = "";
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    onUploadChange(true);
    onError(null);
    setCompressNote(null);

    try {
      const fd = new FormData();
      fd.append("file", file);
      const json = await uploadFilesWithProgress(fd, {
        label: `Video: ${file.name}`,
        kind: "video",
        totalBytes: file.size,
        signal: controller.signal,
        onProgress: setProgress,
      });
      const stat = Array.isArray(json.stats) ? json.stats[0] : null;
      if (stat?.compressed) {
        const origMb = (stat.originalBytes / (1024 * 1024)).toFixed(2);
        const finalMb = (stat.finalBytes / (1024 * 1024)).toFixed(2);
        setCompressNote(`Video dikompresi otomatis: ${origMb} MB → ${finalMb} MB (MP4 H.264).`);
      } else {
        setCompressNote("Video sudah <= 2 MB, disimpan utuh tanpa re-encode.");
      }
      if (json.url) {
        onVideosChange(
          Array.from(new Set([...catalogVideos, json.url])).slice(0, MAX_CATALOG_VIDEOS)
        );
      }
    } catch (err) {
      if (!(err instanceof UploadCancelledError)) {
        onError(
          err instanceof Error
            ? err.message
            : "Koneksi upload video gagal atau terputus. Silakan coba lagi."
        );
      }
    } finally {
      abortRef.current = null;
      setProgress(null);
      onUploadChange(false);
      e.target.value = "";
    }
  }

  function handleAddUrl() {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (catalogVideos.length >= MAX_CATALOG_VIDEOS) {
      onError(`Maksimal ${MAX_CATALOG_VIDEOS} video katalog per produk.`);
      return;
    }
    if (!isValidVideoUrl(trimmed)) {
      onError("Gunakan URL file .mp4/.webm/.ogg atau link YouTube/Vimeo yang valid.");
      return;
    }
    onError(null);
    onVideosChange(Array.from(new Set([...catalogVideos, trimmed])));
    setUrlInput("");
  }

  function moveVideo(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= catalogVideos.length) return;
    const copy = [...catalogVideos];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onVideosChange(copy);
  }

  return (
    <div className="space-y-3 rounded-xl border border-zinc-200 bg-white p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="catalogVideoUrl" className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800">
          <VideoCamera className="h-4 w-4 text-rose-600" weight="bold" />
          <span>Video Katalog ({catalogVideos.length}/{MAX_CATALOG_VIDEOS})</span>
        </label>
        <label
          className={`inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 ${
            uploading || catalogVideos.length >= MAX_CATALOG_VIDEOS
              ? "cursor-not-allowed opacity-60"
              : "cursor-pointer hover:bg-rose-100"
          }`}
        >
          <UploadSimple className="h-3.5 w-3.5" weight="bold" />
          <span>{uploading && progress ? "Uploading..." : "Upload MP4/WebM"}</span>
          <input
            type="file"
            accept="video/mp4,video/webm"
            onChange={handleUpload}
            className="hidden"
            disabled={uploading || catalogVideos.length >= MAX_CATALOG_VIDEOS}
          />
        </label>
      </div>

      {progress && <UploadProgressBar progress={progress} onCancel={cancelUpload} />}

      <p className="text-[11px] text-zinc-500">
        Upload MP4/WebM (input maks. 30 MB), otomatis dikompresi menjadi MP4 H.264 maks. 2 MB agar kompatibel di Safari, iOS, Chrome, Firefox, dan Edge. Mendukung juga link YouTube &amp; Vimeo.
      </p>

      {compressNote && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-medium text-emerald-800">
          {compressNote}
        </p>
      )}

      <div className="flex gap-2">
        <input
          id="catalogVideoUrl"
          type="text"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleAddUrl();
            }
          }}
          placeholder="https://youtube.com/watch?v=... atau /catalog/...mp4"
          className="flex-1 rounded-xl border border-zinc-200 px-3 py-2 text-xs focus:border-teal-600 focus:outline-none"
        />
        <button
          type="button"
          onClick={handleAddUrl}
          disabled={catalogVideos.length >= MAX_CATALOG_VIDEOS || !urlInput.trim()}
          className="inline-flex items-center gap-1 rounded-xl bg-zinc-900 px-3 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" weight="bold" />
          Tambah
        </button>
      </div>

      {catalogVideos.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-200 px-3 py-3 text-center text-xs text-zinc-400">
          Belum ada video katalog. Tambahkan video demo agar pembeli makin yakin.
        </p>
      ) : (
        <ul className="space-y-2">
          {catalogVideos.map((url, idx) => {
            const info = getVideoSourceInfo(url);
            return (
              <li
                key={`${url}-${idx}`}
                className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <span className="mr-2 rounded bg-rose-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-rose-800">
                    {info?.label || "Video"} #{idx + 1}
                  </span>
                  <span className="truncate font-mono text-[11px] text-zinc-600">{url}</span>
                </div>
                <div className="inline-flex shrink-0 items-center gap-0.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveVideo(idx, -1)}
                    aria-label={`Geser atas video ${idx + 1}`}
                    className="rounded p-1 text-zinc-500 hover:bg-zinc-200 disabled:opacity-30"
                  >
                    <ArrowLeft className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === catalogVideos.length - 1}
                    onClick={() => moveVideo(idx, 1)}
                    aria-label={`Geser bawah video ${idx + 1}`}
                    className="rounded p-1 text-zinc-500 hover:bg-zinc-200 disabled:opacity-30"
                  >
                    <ArrowRight className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onVideosChange(catalogVideos.filter((_, i) => i !== idx))}
                    aria-label={`Hapus video ${idx + 1}`}
                    className="rounded p-1 text-rose-500 hover:bg-rose-50"
                  >
                    <Trash className="h-3 w-3" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
