import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildProductMediaList } from "../src/lib/products";
import { detectVideoTypeFromBytes, parseHttpByteRange } from "../src/lib/uploads";
import {
  getVideoSourceInfo,
  isValidVideoUrl,
  parseCatalogVideos,
} from "../src/lib/videos";

describe("Catalog video compatibility and streaming helpers", () => {
  it("parses HTML5, YouTube, and Vimeo URLs safely", () => {
    const mp4 = getVideoSourceInfo("/catalog/dendenshop-demo-preview.mp4");
    assert.equal(mp4?.kind, "html5");
    assert.equal(mp4?.mimeType, "video/mp4");

    const webm = getVideoSourceInfo("/api/uploads/123-abc.webm");
    assert.equal(webm?.kind, "html5");
    assert.equal(webm?.mimeType, "video/webm");

    const yt = getVideoSourceInfo("https://youtu.be/dQw4w9WgXcQ");
    assert.equal(yt?.kind, "youtube");
    assert.equal(
      yt?.embedUrl,
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1"
    );

    const vimeo = getVideoSourceInfo("https://vimeo.com/76979871");
    assert.equal(vimeo?.kind, "vimeo");
    assert.equal(vimeo?.embedUrl, "https://player.vimeo.com/video/76979871");
  });

  it("rejects untrusted iframe hosts, credentials, and script schemes", () => {
    assert.equal(isValidVideoUrl("javascript:alert(1)"), false);
    assert.equal(isValidVideoUrl("https://evil.example/video.html"), false);
    assert.equal(isValidVideoUrl("https://user:pass@cdn.example/v.mp4"), false);
    assert.equal(isValidVideoUrl("/api/uploads/bad.exe"), false);
  });

  it("verifies MP4 ftyp and WebM EBML magic bytes", () => {
    const mp4 = Uint8Array.from([0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x70, 0x34, 0x32]);
    const webm = Uint8Array.from([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0, 0, 0, 0, 0]);
    const fake = new TextEncoder().encode("<html>not a video</html>");

    assert.equal(detectVideoTypeFromBytes(mp4), "video/mp4");
    assert.equal(detectVideoTypeFromBytes(webm), "video/webm");
    assert.equal(detectVideoTypeFromBytes(fake), null);
  });

  it("parses HTTP Range headers for Safari/iOS 206 streaming", () => {
    assert.deepEqual(parseHttpByteRange("bytes=0-99", 1000), { start: 0, end: 99 });
    assert.deepEqual(parseHttpByteRange("bytes=500-", 1000), { start: 500, end: 999 });
    assert.deepEqual(parseHttpByteRange("bytes=-200", 1000), { start: 800, end: 999 });
    assert.equal(parseHttpByteRange("bytes=1500-2000", 1000), "invalid");
    assert.equal(parseHttpByteRange("items=0-1", 1000), "invalid");
    assert.equal(parseHttpByteRange(null, 1000), null);
  });

  it("builds mixed thumbnail, catalog, and video gallery order with poster", () => {
    const videos = parseCatalogVideos(JSON.stringify(["/catalog/demo-preview.mp4"]));
    const items = buildProductMediaList(
      "/catalog/thumb.svg",
      ["/catalog/cat1.svg"],
      videos
    );

    assert.equal(items.length, 3);
    assert.equal(items[0].kind, "thumbnail");
    assert.equal(items[1].kind, "catalog");
    assert.equal(items[2].kind, "video");
    assert.equal(items[2].label, "Video 1");
    assert.equal(items[2].posterUrl, "/catalog/thumb.svg");
  });
});
