import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { generateInvoiceCode } from "../src/lib/format";
import { isValidProductImageUrl } from "../src/lib/products";
import { checkRateLimit, resetRateLimitBuckets } from "../src/lib/rate-limit";
import {
  isSafeSameOrigin,
  isValidInvoiceCode,
  maskEmail,
  maskPhone,
  sanitizeAdminNextPath,
} from "../src/lib/security";
import { detectImageTypeFromBytes } from "../src/lib/uploads";

describe("Web security hardening controls", () => {
  it("verifies magic bytes for PNG, JPEG, GIF, WebP and rejects spoofed files", () => {
    const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const jpg = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const gif = new TextEncoder().encode("GIF89a\x01\x00\x01\x00\x00\x00");
    const webp = new TextEncoder().encode("RIFF1234WEBP");
    const spoofedSvg = new TextEncoder().encode("<svg onload=alert(1)>");

    assert.equal(detectImageTypeFromBytes(png), "image/png");
    assert.equal(detectImageTypeFromBytes(jpg), "image/jpeg");
    assert.equal(detectImageTypeFromBytes(gif), "image/gif");
    assert.equal(detectImageTypeFromBytes(webp), "image/webp");
    assert.equal(detectImageTypeFromBytes(spoofedSvg), null);
  });

  it("enforces sliding-window rate limits cleanly", () => {
    resetRateLimitBuckets();
    const r1 = checkRateLimit("login:1.2.3.4", 2, 60_000, 1000);
    const r2 = checkRateLimit("login:1.2.3.4", 2, 60_000, 2000);
    const r3 = checkRateLimit("login:1.2.3.4", 2, 60_000, 3000);
    const r4 = checkRateLimit("login:1.2.3.4", 2, 60_000, 62_000);

    assert.equal(r1.allowed, true);
    assert.equal(r2.allowed, true);
    assert.equal(r3.allowed, false);
    assert.ok(r3.retryAfterSeconds >= 1);
    assert.equal(r4.allowed, true);
  });

  it("blocks cross-site and mismatched Origin requests (CSRF)", () => {
    const sameOrigin = new Request("http://localhost:3000/api/orders", {
      method: "POST",
      headers: { host: "localhost:3000", origin: "http://localhost:3000" },
    });
    const crossSiteFetch = new Request("http://localhost:3000/api/orders", {
      method: "POST",
      headers: { host: "localhost:3000", "sec-fetch-site": "cross-site" },
    });
    const evilOrigin = new Request("http://localhost:3000/api/orders", {
      method: "POST",
      headers: { host: "localhost:3000", origin: "https://evil.example" },
    });
    const cliClient = new Request("http://localhost:3000/api/orders", {
      method: "POST",
      headers: { host: "localhost:3000" },
    });

    assert.equal(isSafeSameOrigin(sameOrigin), true);
    assert.equal(isSafeSameOrigin(crossSiteFetch), false);
    assert.equal(isSafeSameOrigin(evilOrigin), false);
    assert.equal(isSafeSameOrigin(cliClient), true);
  });

  it("masks buyer PII, guards redirects, and generates 8-char invoice codes", () => {
    assert.equal(maskPhone("6281234567890"), "62812*****890");
    assert.equal(maskEmail("pembeli@gmail.com"), "p***@gmail.com");
    assert.equal(maskEmail(null), null);

    assert.equal(sanitizeAdminNextPath("/admin/produk"), "/admin/produk");
    assert.equal(sanitizeAdminNextPath("//evil.example/admin"), "/admin");
    assert.equal(sanitizeAdminNextPath("/admin\\evil"), "/admin");
    assert.equal(sanitizeAdminNextPath("/admin/login"), "/admin");

    const code = generateInvoiceCode(new Date("2026-12-22T00:00:00Z"));
    assert.match(code, /^DDS-20261222-[A-Z0-9]{8}$/);
    assert.equal(isValidInvoiceCode(code), true);
    assert.equal(isValidInvoiceCode("DDS-20261222-BAD!"), false);
  });

  it("blocks embedded credentials and unsafe image URLs", () => {
    assert.equal(isValidProductImageUrl("https://user:pass@example.com/a.png"), false);
    assert.equal(isValidProductImageUrl("data:image/svg+xml;base64,abc"), false);
    assert.equal(isValidProductImageUrl("/api/uploads/123.svg"), false);
    assert.equal(isValidProductImageUrl("/api/uploads/123-abc.png"), true);
  });
});
