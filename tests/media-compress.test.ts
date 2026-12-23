import assert from "node:assert/strict";
import { describe, it } from "node:test";
import sharp from "sharp";
import {
  buildFfmpegArgs,
  compressImageToLimit,
  compressVideoToLimit,
  computeVideoBitratePlan,
  parseFrameRate,
} from "../src/lib/media-compress";
import {
  detectImageTypeFromBytes,
  MAX_IMAGE_OUTPUT_BYTES,
  MAX_VIDEO_OUTPUT_BYTES,
} from "../src/lib/uploads";

function buildPhotoLikeBuffer(width: number, height: number): Buffer {
  const buf = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 3;
      const wave = Math.sin(x / 18) * 35 + Math.cos(y / 14) * 35;
      const grain = ((x * 37 + y * 17) % 23) - 11;
      buf[idx] = Math.max(0, Math.min(255, Math.round((x / width) * 180 + wave + grain)));
      buf[idx + 1] = Math.max(0, Math.min(255, Math.round((y / height) * 190 - wave * 0.5 + grain)));
      buf[idx + 2] = Math.max(0, Math.min(255, Math.round(110 + wave * 0.8 + grain)));
    }
  }
  return buf;
}

describe("Automatic media compression limits", () => {
  it("keeps images already <= 300 KB byte-for-byte untouched", async () => {
    const smallPng = await sharp({
      create: {
        width: 240,
        height: 180,
        channels: 4,
        background: { r: 15, g: 118, b: 110, alpha: 1 },
      },
    })
      .png()
      .toBuffer();

    assert.ok(smallPng.length < MAX_IMAGE_OUTPUT_BYTES);
    const result = await compressImageToLimit(smallPng, "image/png");
    assert.equal(result.compressed, false);
    assert.equal(result.mode, "original");
    assert.equal(result.ext, "png");
    assert.equal(result.buffer.equals(smallPng), true);
  });

  it("compresses large photo-like PNG > 300 KB to <= 300 KB WebP at original dimensions", async () => {
    const width = 1200;
    const height = 900;
    const bigPng = await sharp(buildPhotoLikeBuffer(width, height), {
      raw: { width, height, channels: 3 },
    })
      .png({ compressionLevel: 1 })
      .toBuffer();

    assert.ok(bigPng.length > MAX_IMAGE_OUTPUT_BYTES);
    const result = await compressImageToLimit(bigPng, "image/png");
    assert.equal(result.compressed, true);
    assert.equal(result.ext, "webp");
    assert.equal(result.contentType, "image/webp");
    assert.ok(result.finalBytes <= MAX_IMAGE_OUTPUT_BYTES);
    assert.equal(detectImageTypeFromBytes(result.buffer), "image/webp");
    assert.equal(result.width, width);
    assert.equal(result.height, height);
  });

  it("uses lossless WebP when a large uncompressed PNG fits <= 300 KB losslessly", async () => {
    const width = 800;
    const height = 600;
    const solid = Buffer.alloc(width * height * 3, 240);
    const uncompressedPng = await sharp(solid, { raw: { width, height, channels: 3 } })
      .png({ compressionLevel: 0 })
      .toBuffer();

    assert.ok(uncompressedPng.length > MAX_IMAGE_OUTPUT_BYTES);
    const result = await compressImageToLimit(uncompressedPng, "image/png");
    assert.equal(result.compressed, true);
    assert.equal(result.mode, "lossless");
    assert.equal(result.ext, "webp");
    assert.ok(result.finalBytes <= MAX_IMAGE_OUTPUT_BYTES);
    assert.equal(result.width, width);
    assert.equal(result.height, height);
  });

  it("computes safe H.264 bitrate plans for <= 2 MB video target and rejects excessive durations", () => {
    const shortPlan = computeVideoBitratePlan(10, true);
    assert.ok(shortPlan);
    assert.equal(shortPlan.audioKbps, 64);
    assert.ok(shortPlan.videoKbps > 1000);

    const silentPlan = computeVideoBitratePlan(30, false);
    assert.ok(silentPlan);
    assert.equal(silentPlan.audioKbps, 0);
    assert.ok(silentPlan.videoKbps > 400);

    const tooLong = computeVideoBitratePlan(600, true);
    assert.equal(tooLong, null);
  });

  it("keeps videos already <= 2 MB byte-for-byte untouched", async () => {
    const smallMp4Header = Buffer.from([
      0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d, 0x00, 0x00, 0x00,
      0x01,
    ]);
    assert.ok(smallMp4Header.length < MAX_VIDEO_OUTPUT_BYTES);
    const result = await compressVideoToLimit(smallMp4Header, "video/mp4");
    assert.equal(result.compressed, false);
    assert.equal(result.mode, "original");
    assert.equal(result.buffer.equals(smallMp4Header), true);
  });

  it("parses rational frame rates and caps high-fps Retina screen recordings to 1280px 30fps veryfast", () => {
    assert.equal(Math.round(parseFrameRate("9190/167") * 100) / 100, 55.03);
    assert.equal(parseFrameRate("60/1"), 60);
    assert.equal(parseFrameRate("0/0"), 0);
    assert.equal(parseFrameRate("invalid"), 0);

    const plan = computeVideoBitratePlan(16.7, false, Math.floor(MAX_VIDEO_OUTPUT_BYTES * 0.88));
    assert.ok(plan);

    const highFpsArgs = buildFfmpegArgs("/tmp/in.mp4", "/tmp/out.mp4", plan, 1280, 55.03);
    const vfHigh = highFpsArgs[highFpsArgs.indexOf("-vf") + 1];
    assert.match(vfHigh, /min\(1280,iw\)/);
    assert.match(vfHigh, /fps=30/);
    assert.equal(highFpsArgs[highFpsArgs.indexOf("-preset") + 1], "veryfast");
    assert.ok(highFpsArgs.includes("-nostats"));

    const normalFpsArgs = buildFfmpegArgs("/tmp/in.mp4", "/tmp/out.mp4", plan, 1280, 30);
    const vfNormal = normalFpsArgs[normalFpsArgs.indexOf("-vf") + 1];
    assert.doesNotMatch(vfNormal, /fps=30/);
  });
});
