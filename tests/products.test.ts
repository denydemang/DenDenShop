import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildProductMediaList,
  isValidProductImageUrl,
  parseGalleryImages,
} from "../src/lib/products";

describe("Product thumbnail and catalog media helpers", () => {
  it("accepts safe catalog, upload, and http(s) URLs", () => {
    assert.equal(isValidProductImageUrl("/catalog/dendenshop-sample-thumb.svg"), true);
    assert.equal(isValidProductImageUrl("/catalog/dendenshop-icons-ui-thumb.jpg"), true);
    assert.equal(isValidProductImageUrl("/api/uploads/1234-abcdef.png"), true);
    assert.equal(isValidProductImageUrl("https://cdn.example.com/item.webp"), true);
  });

  it("rejects traversal, script schemes, and untrusted local paths", () => {
    assert.equal(isValidProductImageUrl("javascript:alert(1)"), false);
    assert.equal(isValidProductImageUrl("/catalog/../secret.png"), false);
    assert.equal(isValidProductImageUrl("/etc/passwd"), false);
    assert.equal(isValidProductImageUrl(""), false);
  });

  it("parses JSON gallery arrays safely and deduplicates entries", () => {
    const raw = JSON.stringify([
      "/catalog/item-cat1.svg",
      "/catalog/item-cat1.svg",
      "javascript:bad()",
      "/catalog/item-cat2.svg",
    ]);
    assert.deepEqual(parseGalleryImages(raw), [
      "/catalog/item-cat1.svg",
      "/catalog/item-cat2.svg",
    ]);
    assert.deepEqual(parseGalleryImages("not-json"), []);
  });

  it("orders thumbnail first and deduplicates it from catalog slides", () => {
    const media = buildProductMediaList("/catalog/thumb.svg", [
      "/catalog/thumb.svg",
      "/catalog/cat1.svg",
      "/catalog/cat2.svg",
    ]);
    assert.deepEqual(
      media.map((m) => ({ label: m.label, kind: m.kind })),
      [
        { label: "Thumbnail", kind: "thumbnail" },
        { label: "Katalog 1", kind: "catalog" },
        { label: "Katalog 2", kind: "catalog" },
      ]
    );
  });
});
