"use client";

import { SpinnerGap, UploadSimple, X } from "@phosphor-icons/react";
import {
  formatUploadBytes,
  formatUploadSpeed,
  type UploadProgressState,
} from "@/lib/upload-client";

export function UploadProgressBar({
  progress,
  onCancel,
}: {
  progress: UploadProgressState;
  onCancel?: () => void;
}) {
  const isProcessing = progress.phase === "processing";
  const speedText = !isProcessing ? formatUploadSpeed(progress.speedBps) : "";
  const clampedPercent = Math.max(0, Math.min(100, progress.percent));

  return (
    <div
      role="status"
      aria-live="polite"
      className="space-y-2 rounded-xl border border-teal-200 bg-teal-50/70 p-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2 text-xs font-semibold text-teal-950">
          {isProcessing ? (
            <SpinnerGap className="h-3.5 w-3.5 shrink-0 animate-spin text-teal-700" weight="bold" />
          ) : (
            <UploadSimple className="h-3.5 w-3.5 shrink-0 text-teal-700" weight="bold" />
          )}
          <span className="truncate">{progress.label}</span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="font-mono text-xs font-bold text-teal-800 tabular-nums">
            {isProcessing ? "Memproses..." : `${clampedPercent}%`}
          </span>
          {onCancel && !isProcessing && (
            <button
              type="button"
              onClick={onCancel}
              aria-label="Batalkan upload"
              className="inline-flex items-center gap-0.5 rounded-lg border border-teal-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-zinc-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
            >
              <X className="h-3 w-3" weight="bold" />
              <span>Batal</span>
            </button>
          )}
        </div>
      </div>

      <div
        role="progressbar"
        aria-label={progress.label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clampedPercent}
        className="h-2 w-full overflow-hidden rounded-full bg-teal-100"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-150 ease-out ${
            isProcessing ? "animate-pulse bg-teal-700" : "bg-teal-600"
          }`}
          style={{ width: `${isProcessing ? 100 : Math.max(clampedPercent, 4)}%` }}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-teal-900/80">
        <span className="font-mono tabular-nums">
          {formatUploadBytes(progress.loadedBytes)} / {formatUploadBytes(progress.totalBytes)}
        </span>
        <span>
          {isProcessing
            ? "Mengompresi & menyimpan file di server..."
            : speedText || "Mengirim data ke server..."}
        </span>
      </div>
    </div>
  );
}
