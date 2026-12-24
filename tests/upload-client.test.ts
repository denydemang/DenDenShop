import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CLIENT_MAX_IMAGE_BYTES,
  CLIENT_MAX_VIDEO_BYTES,
  formatUploadBytes,
  formatUploadSpeed,
  parseUploadResponsePayload,
  validateUploadFileSize,
} from "../src/lib/upload-client";
import { MAX_UPLOAD_BYTES, MAX_VIDEO_UPLOAD_BYTES } from "../src/lib/uploads";

describe("Upload client limits and progress helpers", () => {
  it("keeps client and server image (5 MB) and video (30 MB) limits in sync", () => {
    assert.equal(MAX_UPLOAD_BYTES, 5 * 1024 * 1024);
    assert.equal(CLIENT_MAX_IMAGE_BYTES, MAX_UPLOAD_BYTES);
    assert.equal(MAX_VIDEO_UPLOAD_BYTES, 30 * 1024 * 1024);
    assert.equal(CLIENT_MAX_VIDEO_BYTES, MAX_VIDEO_UPLOAD_BYTES);
  });

  it("validates image and video file sizes before upload", () => {
    assert.match(validateUploadFileSize({ name: "a.png", size: 0 }, "image") ?? "", /kosong/i);
    assert.equal(validateUploadFileSize({ name: "ok.png", size: 5 * 1024 * 1024 }, "image"), null);
    assert.match(
      validateUploadFileSize({ name: "big.png", size: 5 * 1024 * 1024 + 1 }, "image") ?? "",
      /5 MB/
    );
    assert.equal(
      validateUploadFileSize({ name: "ok.mp4", size: 30 * 1024 * 1024 }, "video"),
      null
    );
    assert.match(
      validateUploadFileSize({ name: "big.mp4", size: 31 * 1024 * 1024 }, "video") ?? "",
      /30 MB/
    );
  });

  it("formats upload bytes and speeds cleanly", () => {
    assert.equal(formatUploadBytes(0), "0 KB");
    assert.equal(formatUploadBytes(128 * 1024), "128 KB");
    assert.equal(formatUploadBytes(2.5 * 1024 * 1024), "2.50 MB");
    assert.equal(formatUploadSpeed(0), "");
    assert.equal(formatUploadSpeed(512 * 1024), "512 KB/dtk");
    assert.equal(formatUploadSpeed(2.4 * 1024 * 1024), "2.4 MB/dtk");
  });

  it("parses JSON and non-JSON server responses safely", () => {
    const ok = parseUploadResponsePayload(
      200,
      JSON.stringify({ url: "/api/uploads/1.webp", stats: [] }),
      "image"
    );
    assert.equal(ok.ok, true);

    const err413 = parseUploadResponsePayload(413, "<html>Too Large</html>", "image");
    assert.equal(err413.ok, false);
    if (!err413.ok) assert.match(err413.error, /413/);

    const err500 = parseUploadResponsePayload(500, "Internal Error", "video");
    assert.equal(err500.ok, false);
    if (!err500.ok) assert.match(err500.error, /500/);

    const errInvalid = parseUploadResponsePayload(200, JSON.stringify({ ok: true }), "image");
    assert.equal(errInvalid.ok, false);
  });
});
