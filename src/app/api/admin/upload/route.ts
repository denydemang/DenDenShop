import crypto from "node:crypto";
import path from "node:path";
import { writeFile } from "node:fs/promises";
import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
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

async function saveUploadedFile(file: File, uploadDir: string): Promise<string> {
  const isImageMime = Boolean(ALLOWED_IMAGE_TYPES[file.type]);
  const isVideoMime = Boolean(ALLOWED_VIDEO_TYPES[file.type]);

  if (!isImageMime && !isVideoMime) {
    throw new Error("Format didukung: PNG, JPG, WebP, GIF, MP4, atau WebM.");
  }

  const maxBytes = isVideoMime ? MAX_VIDEO_UPLOAD_BYTES : MAX_UPLOAD_BYTES;
  if (file.size === 0 || file.size > maxBytes) {
    throw new Error(
      isVideoMime
        ? "Ukuran video harus antara 1 byte hingga 20 MB per file."
        : "Ukuran gambar harus antara 1 byte hingga 3 MB per file."
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  let safeExt: string;

  if (isVideoMime) {
    const detectedVideo = detectVideoTypeFromBytes(buffer);
    if (!detectedVideo || detectedVideo !== file.type) {
      throw new Error("Isi file tidak cocok dengan format video MP4/WebM yang valid.");
    }
    safeExt = ALLOWED_VIDEO_TYPES[detectedVideo];
  } else {
    const detectedImage = detectImageTypeFromBytes(buffer);
    if (!detectedImage || detectedImage !== file.type) {
      throw new Error("Isi file tidak cocok dengan format gambar yang diizinkan.");
    }
    safeExt = ALLOWED_IMAGE_TYPES[detectedImage];
  }

  const filename = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}.${safeExt}`;
  await writeFile(path.join(uploadDir, filename), buffer);
  return `/api/uploads/${filename}`;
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

  const formData = await req.formData();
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
  const urls: string[] = [];

  try {
    for (const file of collected) {
      urls.push(await saveUploadedFile(file, uploadDir));
    }
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menyimpan file." },
      { status: 400 }
    );
  }

  return NextResponse.json({
    url: urls[0],
    urls,
    filename: path.basename(urls[0]),
  });
}
