export const CLIENT_MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const CLIENT_MAX_VIDEO_BYTES = 30 * 1024 * 1024;

export interface UploadProgressState {
  phase: "uploading" | "processing";
  label: string;
  percent: number;
  loadedBytes: number;
  totalBytes: number;
  speedBps: number;
}

export interface UploadApiStat {
  url: string;
  originalBytes: number;
  finalBytes: number;
  compressed: boolean;
  mode: string;
  width?: number;
  height?: number;
}

export interface UploadApiResponse {
  error?: string;
  url?: string;
  urls?: string[];
  stats?: UploadApiStat[];
}

export function formatUploadBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function formatUploadSpeed(bps: number): string {
  if (!Number.isFinite(bps) || bps <= 0) return "";
  if (bps >= 1024 * 1024) return `${(bps / (1024 * 1024)).toFixed(1)} MB/dtk`;
  return `${Math.max(1, Math.round(bps / 1024))} KB/dtk`;
}

export function validateUploadFileSize(
  file: { name?: string; size: number },
  kind: "image" | "video"
): string | null {
  const maxBytes = kind === "video" ? CLIENT_MAX_VIDEO_BYTES : CLIENT_MAX_IMAGE_BYTES;
  const maxMb = kind === "video" ? 30 : 5;
  const label = kind === "video" ? "video" : "gambar";
  const namePart = file.name ? ` "${file.name}"` : "";

  if (file.size <= 0) {
    return `File ${label}${namePart} kosong (0 byte).`;
  }
  if (file.size > maxBytes) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    return `Ukuran file ${label}${namePart} (${sizeMb} MB) melebihi batas maksimal ${maxMb} MB.`;
  }
  return null;
}

export function parseUploadResponsePayload(
  status: number,
  rawText: string,
  kind: "image" | "video"
): { ok: true; data: UploadApiResponse } | { ok: false; error: string } {
  let json: UploadApiResponse | null = null;
  try {
    json = rawText ? (JSON.parse(rawText) as UploadApiResponse) : null;
  } catch {
    json = null;
  }

  const label = kind === "video" ? "video" : "gambar";
  if (status < 200 || status >= 300) {
    return {
      ok: false,
      error:
        json?.error ||
        (status === 413
          ? "Ukuran upload ditolak server atau reverse proxy (HTTP 413)."
          : `Gagal upload ${label} (HTTP ${status}).`),
    };
  }

  if (!json?.url) {
    return { ok: false, error: `Respons server upload ${label} tidak valid.` };
  }

  return { ok: true, data: json };
}

export class UploadCancelledError extends Error {
  constructor() {
    super("UPLOAD_CANCELLED");
    this.name = "UploadCancelledError";
  }
}

export function uploadFilesWithProgress(
  formData: FormData,
  options: {
    label: string;
    kind: "image" | "video";
    totalBytes: number;
    signal?: AbortSignal;
    onProgress: (state: UploadProgressState) => void;
  }
): Promise<UploadApiResponse> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const startedAt = Date.now();
    let settled = false;

    const cleanupAbort = () => {
      options.signal?.removeEventListener("abort", handleAbort);
    };

    const handleAbort = () => {
      if (settled) return;
      settled = true;
      xhr.abort();
      cleanupAbort();
      reject(new UploadCancelledError());
    };

    if (options.signal?.aborted) {
      reject(new UploadCancelledError());
      return;
    }
    options.signal?.addEventListener("abort", handleAbort);

    options.onProgress({
      phase: "uploading",
      label: options.label,
      percent: 0,
      loadedBytes: 0,
      totalBytes: options.totalBytes,
      speedBps: 0,
    });

    xhr.upload.addEventListener("progress", (event) => {
      if (settled) return;
      const total = event.lengthComputable && event.total > 0 ? event.total : options.totalBytes;
      const loaded = Math.min(total, event.loaded);
      const percent = total > 0 ? Math.min(100, Math.round((loaded / total) * 100)) : 0;
      const elapsedSec = Math.max(0.15, (Date.now() - startedAt) / 1000);
      const speedBps = loaded / elapsedSec;
      const phase = percent >= 100 ? "processing" : "uploading";

      options.onProgress({
        phase,
        label: options.label,
        percent,
        loadedBytes: loaded,
        totalBytes: total,
        speedBps,
      });
    });

    xhr.upload.addEventListener("load", () => {
      if (settled) return;
      options.onProgress({
        phase: "processing",
        label: options.label,
        percent: 100,
        loadedBytes: options.totalBytes,
        totalBytes: options.totalBytes,
        speedBps: 0,
      });
    });

    xhr.addEventListener("load", () => {
      if (settled) return;
      settled = true;
      cleanupAbort();
      const parsed = parseUploadResponsePayload(xhr.status, xhr.responseText, options.kind);
      if (!parsed.ok) {
        reject(new Error(parsed.error));
        return;
      }
      resolve(parsed.data);
    });

    xhr.addEventListener("error", () => {
      if (settled) return;
      settled = true;
      cleanupAbort();
      reject(new Error(`Koneksi upload ${options.kind === "video" ? "video" : "gambar"} gagal atau terputus. Silakan coba lagi.`));
    });

    xhr.addEventListener("timeout", () => {
      if (settled) return;
      settled = true;
      cleanupAbort();
      reject(new Error("Waktu upload habis. Periksa koneksi Anda lalu coba lagi."));
    });

    xhr.open("POST", "/api/admin/upload");
    xhr.withCredentials = true;
    xhr.timeout = options.kind === "video" ? 180_000 : 90_000;
    xhr.send(formData);
  });
}
