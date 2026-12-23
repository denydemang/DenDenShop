import { execFile } from "node:child_process";
import crypto from "node:crypto";
import { readFile, unlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import sharp from "sharp";
import {
  ALLOWED_IMAGE_TYPES,
  ALLOWED_VIDEO_TYPES,
  detectVideoTypeFromBytes,
  MAX_IMAGE_OUTPUT_BYTES,
  MAX_VIDEO_OUTPUT_BYTES,
} from "./uploads";

const execFileAsync = promisify(execFile);

const MAX_INPUT_PIXELS = 64_000_000;
const FULL_RES_QUALITIES = [90, 82, 74, 66, 58, 50];
const RESIZE_MAX_EDGES = [1920, 1600, 1280, 1080];
const RESIZE_QUALITIES = [82, 72, 60, 48];
const WEBP_EFFORT = 4;
const VIDEO_ATTEMPTS = [
  { maxEdge: 1280, budgetRatio: 0.88 },
  { maxEdge: 1080, budgetRatio: 0.82 },
  { maxEdge: 960, budgetRatio: 0.76 },
  { maxEdge: 854, budgetRatio: 0.7 },
  { maxEdge: 640, budgetRatio: 0.65 },
] as const;
const VIDEO_MAX_FPS = 30;
const VIDEO_TIMEOUT_MS = 90_000;

export class MediaCompressionError extends Error {
  status: number;

  constructor(message: string, status = 422) {
    super(message);
    this.name = "MediaCompressionError";
    this.status = status;
  }
}

export interface CompressedMediaResult {
  buffer: Buffer;
  ext: string;
  contentType: string;
  originalBytes: number;
  finalBytes: number;
  compressed: boolean;
  mode: "original" | "lossless" | "webp-adaptive" | "h264-adaptive";
  width?: number;
  height?: number;
}

export interface VideoBitratePlan {
  videoKbps: number;
  audioKbps: number;
  maxrateKbps: number;
  bufsizeKbps: number;
}

export function computeVideoBitratePlan(
  durationSec: number,
  hasAudio: boolean,
  targetBytes = Math.floor(MAX_VIDEO_OUTPUT_BYTES * 0.9)
): VideoBitratePlan | null {
  if (!Number.isFinite(durationSec) || durationSec <= 0 || targetBytes <= 0) {
    return null;
  }
  const totalKbps = (targetBytes * 8) / (durationSec * 1000);
  const audioKbps = !hasAudio ? 0 : totalKbps >= 260 ? 64 : totalKbps >= 160 ? 48 : 32;
  const videoKbps = Math.floor(totalKbps - audioKbps);
  if (videoKbps < 80) return null;

  return {
    videoKbps,
    audioKbps,
    maxrateKbps: Math.round(videoKbps * 1.15),
    bufsizeKbps: Math.round(videoKbps * 2),
  };
}

async function tryFullResolutionWebp(
  input: Buffer,
  isGif: boolean,
  maxBytes: number,
  canTryLossless: boolean
): Promise<{ buffer: Buffer; mode: "lossless" | "webp-adaptive" } | null> {
  if (canTryLossless) {
    const lossless = await sharp(input, { animated: isGif, limitInputPixels: MAX_INPUT_PIXELS })
      .rotate()
      .webp({ lossless: true, effort: WEBP_EFFORT })
      .toBuffer();
    if (lossless.length <= maxBytes) {
      return { buffer: lossless, mode: "lossless" };
    }
  }

  for (const quality of FULL_RES_QUALITIES) {
    const candidate = await sharp(input, { animated: isGif, limitInputPixels: MAX_INPUT_PIXELS })
      .rotate()
      .webp({ quality, effort: WEBP_EFFORT, smartSubsample: true })
      .toBuffer();
    if (candidate.length <= maxBytes) {
      return { buffer: candidate, mode: "webp-adaptive" };
    }
  }
  return null;
}

async function tryDownscaledWebp(
  input: Buffer,
  isGif: boolean,
  maxBytes: number
): Promise<Buffer | null> {
  for (const maxEdge of RESIZE_MAX_EDGES) {
    for (const quality of RESIZE_QUALITIES) {
      const candidate = await sharp(input, { animated: isGif, limitInputPixels: MAX_INPUT_PIXELS })
        .rotate()
        .resize({
          width: maxEdge,
          height: maxEdge,
          fit: "inside",
          withoutEnlargement: true,
          kernel: "lanczos3",
        })
        .webp({ quality, effort: WEBP_EFFORT, smartSubsample: true })
        .toBuffer();
      if (candidate.length <= maxBytes) return candidate;
    }
  }
  return null;
}

export async function compressImageToLimit(
  input: Buffer,
  detectedMime: "image/png" | "image/jpeg" | "image/webp" | "image/gif",
  maxBytes = MAX_IMAGE_OUTPUT_BYTES
): Promise<CompressedMediaResult> {
  const isGif = detectedMime === "image/gif";
  const metadata = await sharp(input, {
    animated: isGif,
    limitInputPixels: MAX_INPUT_PIXELS,
  }).metadata();

  if (input.length <= maxBytes) {
    return {
      buffer: input,
      ext: ALLOWED_IMAGE_TYPES[detectedMime],
      contentType: detectedMime,
      originalBytes: input.length,
      finalBytes: input.length,
      compressed: false,
      mode: "original",
      width: metadata.width,
      height: metadata.height,
    };
  }

  const canTryLossless = detectedMime !== "image/jpeg";
  const fullRes = await tryFullResolutionWebp(input, isGif, maxBytes, canTryLossless);
  const chosenBuffer = fullRes?.buffer ?? (await tryDownscaledWebp(input, isGif, maxBytes));
  const chosenMode = fullRes?.mode ?? "webp-adaptive";

  if (!chosenBuffer) {
    throw new MediaCompressionError(
      "Gambar terlalu kompleks untuk dikompresi hingga maks. 300 KB tanpa merusak kualitas. Gunakan gambar berdimensi lebih kecil."
    );
  }

  const outMeta = await sharp(chosenBuffer, {
    animated: isGif,
    limitInputPixels: MAX_INPUT_PIXELS,
  }).metadata();

  return {
    buffer: chosenBuffer,
    ext: "webp",
    contentType: "image/webp",
    originalBytes: input.length,
    finalBytes: chosenBuffer.length,
    compressed: true,
    mode: chosenMode,
    width: outMeta.width,
    height: outMeta.height,
  };
}

interface ProbeResult {
  durationSec: number;
  width: number;
  height: number;
  fps: number;
  hasAudio: boolean;
}

export function parseFrameRate(raw: string | undefined): number {
  if (!raw) return 0;
  const [numRaw, denRaw] = raw.split("/");
  const num = Number(numRaw);
  const den = denRaw === undefined ? 1 : Number(denRaw);
  if (!Number.isFinite(num) || !Number.isFinite(den) || num <= 0 || den <= 0) {
    return 0;
  }
  const fps = num / den;
  return Number.isFinite(fps) && fps > 0 && fps <= 240 ? fps : 0;
}

function isMissingBinaryError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: string }).code === "ENOENT"
  );
}

async function probeVideo(filePath: string): Promise<ProbeResult> {
  try {
    const { stdout } = await execFileAsync(
      "ffprobe",
      [
        "-v",
        "error",
        "-protocol_whitelist",
        "file,pipe",
        "-show_entries",
        "format=duration:stream=codec_type,width,height,r_frame_rate,avg_frame_rate",
        "-of",
        "json",
        filePath,
      ],
      { timeout: 15_000, maxBuffer: 1_024 * 1_024 }
    );
    const parsed = JSON.parse(stdout) as {
      format?: { duration?: string };
      streams?: {
        codec_type?: string;
        width?: number;
        height?: number;
        r_frame_rate?: string;
        avg_frame_rate?: string;
      }[];
    };
    const durationSec = Number(parsed.format?.duration || "0");
    const videoStream = parsed.streams?.find((s) => s.codec_type === "video");
    const hasAudio = Boolean(parsed.streams?.some((s) => s.codec_type === "audio"));

    if (!Number.isFinite(durationSec) || durationSec <= 0 || !videoStream) {
      throw new MediaCompressionError("Metadata video tidak dapat dibaca.");
    }

    const fps =
      parseFrameRate(videoStream.avg_frame_rate) || parseFrameRate(videoStream.r_frame_rate);

    return {
      durationSec,
      width: Number(videoStream.width || 0),
      height: Number(videoStream.height || 0),
      fps,
      hasAudio,
    };
  } catch (err) {
    if (err instanceof MediaCompressionError) throw err;
    if (isMissingBinaryError(err)) {
      throw new MediaCompressionError(
        "Kompresor video (ffmpeg) belum terpasang di server. Jalankan melalui Docker atau pasang ffmpeg.",
        500
      );
    }
    throw new MediaCompressionError("Gagal membaca file video untuk kompresi.");
  }
}

export function buildFfmpegArgs(
  inputPath: string,
  outputPath: string,
  plan: VideoBitratePlan,
  maxEdge: number,
  sourceFps = 0
): string[] {
  const filters = [
    `scale='if(gte(iw,ih),trunc(min(${maxEdge},iw)/2)*2,-2)':'if(lt(iw,ih),trunc(min(${maxEdge},ih)/2)*2,-2)':flags=lanczos`,
  ];
  if (sourceFps > VIDEO_MAX_FPS + 0.5) {
    filters.push(`fps=${VIDEO_MAX_FPS}`);
  }

  const args = [
    "-nostdin",
    "-nostats",
    "-loglevel",
    "warning",
    "-y",
    "-protocol_whitelist",
    "file,pipe",
    "-i",
    inputPath,
    "-map",
    "0:v:0",
    "-map",
    "0:a:0?",
    "-vf",
    filters.join(","),
    "-c:v",
    "libx264",
    "-profile:v",
    "main",
    "-level",
    "4.0",
    "-pix_fmt",
    "yuv420p",
    "-preset",
    "veryfast",
    "-b:v",
    `${plan.videoKbps}k`,
    "-maxrate",
    `${plan.maxrateKbps}k`,
    "-bufsize",
    `${plan.bufsizeKbps}k`,
    "-threads",
    "2",
    "-x264-params",
    "threads=2:lookahead-threads=1",
    "-movflags",
    "+faststart",
  ];

  if (plan.audioKbps > 0) {
    args.push("-c:a", "aac", "-b:a", `${plan.audioKbps}k`, "-ac", "2");
  } else {
    args.push("-an");
  }

  args.push(outputPath);
  return args;
}

async function safeUnlink(filePath: string) {
  try {
    await unlink(filePath);
  } catch {
    // Ignore missing temp files during cleanup
  }
}

export async function compressVideoToLimit(
  input: Buffer,
  detectedMime: "video/mp4" | "video/webm",
  maxBytes = MAX_VIDEO_OUTPUT_BYTES
): Promise<CompressedMediaResult> {
  if (input.length <= maxBytes) {
    return {
      buffer: input,
      ext: ALLOWED_VIDEO_TYPES[detectedMime],
      contentType: detectedMime,
      originalBytes: input.length,
      finalBytes: input.length,
      compressed: false,
      mode: "original",
    };
  }

  const token = crypto.randomBytes(12).toString("hex");
  const inExt = ALLOWED_VIDEO_TYPES[detectedMime];
  const inputPath = path.join(os.tmpdir(), `dds-in-${token}.${inExt}`);
  const outputPath = path.join(os.tmpdir(), `dds-out-${token}.mp4`);

  try {
    await writeFile(inputPath, input);
    const info = await probeVideo(inputPath);
    const initialPlan = computeVideoBitratePlan(
      info.durationSec,
      info.hasAudio,
      Math.floor(maxBytes * 0.9)
    );
    if (!initialPlan) {
      throw new MediaCompressionError(
        "Durasi video terlalu panjang untuk dikompresi hingga maks. 2 MB tanpa merusak gambar. Pangkas durasi atau gunakan link YouTube/Vimeo."
      );
    }

    for (const attempt of VIDEO_ATTEMPTS) {
      const plan = computeVideoBitratePlan(
        info.durationSec,
        info.hasAudio,
        Math.floor(maxBytes * attempt.budgetRatio)
      );
      if (!plan) break;

      await execFileAsync(
        "ffmpeg",
        buildFfmpegArgs(inputPath, outputPath, plan, attempt.maxEdge, info.fps),
        {
          timeout: VIDEO_TIMEOUT_MS,
          maxBuffer: 4 * 1_024 * 1_024,
        }
      );

      const outBuffer = await readFile(outputPath);
      if (outBuffer.length <= maxBytes && detectVideoTypeFromBytes(outBuffer) === "video/mp4") {
        const outInfo = await probeVideo(outputPath).catch(() => info);
        return {
          buffer: outBuffer,
          ext: "mp4",
          contentType: "video/mp4",
          originalBytes: input.length,
          finalBytes: outBuffer.length,
          compressed: true,
          mode: "h264-adaptive",
          width: outInfo.width || info.width,
          height: outInfo.height || info.height,
        };
      }
    }

    throw new MediaCompressionError(
      "Video gagal dikompresi hingga maks. 2 MB tanpa merusak kualitas. Pangkas durasi atau gunakan link YouTube/Vimeo."
    );
  } catch (err) {
    if (err instanceof MediaCompressionError) throw err;
    if (isMissingBinaryError(err)) {
      throw new MediaCompressionError(
        "Kompresor video (ffmpeg) belum terpasang di server. Jalankan melalui Docker atau pasang ffmpeg.",
        500
      );
    }
    const execErr = err as {
      killed?: boolean;
      signal?: string;
      code?: string | number;
      stderr?: string;
    };
    if (execErr?.killed || execErr?.code === "ETIMEDOUT") {
      console.error("[media-compress] ffmpeg timed out:", {
        signal: execErr.signal,
        bytes: input.length,
      });
      throw new MediaCompressionError(
        "Proses kompresi video melebihi batas waktu server. Pangkas durasi video atau gunakan link YouTube/Vimeo.",
        504
      );
    }
    console.error("[media-compress] ffmpeg failed:", {
      code: execErr?.code,
      signal: execErr?.signal,
      stderr: typeof execErr?.stderr === "string" ? execErr.stderr.slice(-600) : undefined,
    });
    throw new MediaCompressionError("Gagal mengompresi file video.");
  } finally {
    await safeUnlink(inputPath);
    await safeUnlink(outputPath);
  }
}
