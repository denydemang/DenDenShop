import crypto from "node:crypto";
import path from "node:path";
import { writeFile } from "node:fs/promises";
import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import {
  compressImageToLimit,
  compressVideoToLimit,
  MediaCompressionError,
} from "@/lib/media-compress";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { assertSameOrigin, getClientIp } from "@/lib/security";
import {
  ALLOWED_IMAGE_TYPES,
  ALLOWED_VIDEO_TYPES,
  detectImageTypeFromBytes,
  detectVideoTypeFromBytes,
  ensureUploadDir,
  MAX_UPLOAD_BYTES,
  MAX_VIDEO_UPLOAD_BYTES,
} from "@/lib/uploads";

interface SavedUploadStat {
  url: string;
  originalBytes: number;
  finalBytes: number;
  compressed: boolean;
  mode: string;
  width?: number;
  height?: number;
}

async function saveUploadedFile(file: File, uploadDir: string): Promise<SavedUploadStat> {
  const isImageMime = Boolean(ALLOWED_IMAGE_TYPES[file.type]);
  const isVideoMime = Boolean(ALLOWED_VIDEO_TYPES[file.type]);

  if (!isImageMime && !isVideoMime) {
    throw new Error("Format didukung: PNG, JPG, WebP, GIF, MP4, atau WebM.");
  }

  const maxBytes = isVideoMime ? MAX_VIDEO_UPLOAD_BYTES : MAX_UPLOAD_BYTES;
  if (file.size === 0 || file.size > maxBytes) {
    const fileSizeMb = (file.size / (1024 * 1024)).toFixed(2);
    throw new Error(
      isVideoMime
        ? `Ukuran input video (${fileSizeMb} MB) harus antara 1 byte hingga 30 MB per file.`
        : `Ukuran input gambar (${fileSizeMb} MB) harus antara 1 byte hingga 10 MB per file.`
    );
  }

  const rawBuffer = Buffer.from(await file.arrayBuffer());
  let processed;

  if (isVideoMime) {
    const detectedVideo = detectVideoTypeFromBytes(rawBuffer);
    if (!detectedVideo || detectedVideo !== file.type) {
      throw new Error("Isi file tidak cocok dengan format video MP4/WebM yang valid.");
    }
    processed = await compressVideoToLimit(rawBuffer, detectedVideo);
  } else {
    const detectedImage = detectImageTypeFromBytes(rawBuffer);
    if (!detectedImage || detectedImage !== file.type) {
      throw new Error("Isi file tidak cocok dengan format gambar yang diizinkan.");
    }
    processed = await compressImageToLimit(rawBuffer, detectedImage);
  }

  const filename = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}.${processed.ext}`;
  await writeFile(path.join(uploadDir, filename), processed.buffer);

  return {
    url: `/api/uploads/${filename}`,
    originalBytes: processed.originalBytes,
    finalBytes: processed.finalBytes,
    compressed: processed.compressed,
    mode: processed.mode,
    width: processed.width,
    height: processed.height,
  };
}

export async function POST(req: NextRequest) {
  const csrfError = assertSameOrigin(req);
  if (csrfError) return csrfError;

  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const ip = getClientIp(req);
  const limit = checkRateLimit(`upload:${auth.session.sub}:${ip}`, 20, 10 * 60 * 1000);
  if (!limit.allowed) {
    return rateLimitResponse(limit.retryAfterSeconds, "Batas upload tercapai. Tunggu sebentar.");
  }

  const contentLength = Number(req.headers.get("content-length") || "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_VIDEO_UPLOAD_BYTES * 2 + 2_000_000) {
    return NextResponse.json({ error: "Total ukuran upload terlalu besar." }, { status: 413 });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { error: "Data upload tidak valid atau terpotong saat dikirim. Silakan coba lagi." },
      { status: 400 }
    );
  }
  const collected = [
    ...formData.getAll("files"),
    ...formData.getAll("file"),
  ].filter((entry): entry is File => entry instanceof File);

  if (collected.length === 0) {
    return NextResponse.json({ error: "File media tidak ditemukan." }, { status: 400 });
  }
  if (collected.length > 8) {
    return NextResponse.json(
      { error: "Maksimal 8 file dalam satu kali upload." },
      { status: 400 }
    );
  }

  const uploadDir = await ensureUploadDir();
  const results: SavedUploadStat[] = [];

  try {
    for (const file of collected) {
      results.push(await saveUploadedFile(file, uploadDir));
    }
  } catch (err) {
    const status = err instanceof MediaCompressionError ? err.status : 400;
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menyimpan file." },
      { status }
    );
  }

  const urls = results.map((item) => item.url);
  return NextResponse.json({
    url: urls[0],
    urls,
    filename: path.basename(urls[0]),
    stats: results,
  });
}
