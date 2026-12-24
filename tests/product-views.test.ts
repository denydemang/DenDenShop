import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatViewCount } from "../src/lib/format";
import {
  computeVisitorHash,
  getJakartaDateKey,
  isLikelyBotUserAgent,
  isPrefetchRequest,
  normalizeUserAgentFamily,
} from "../src/lib/product-views";
import { getClientIp } from "../src/lib/security";

describe("Product visitor counter helpers", () => {
  it("detects bots and empty user-agents while allowing real browsers", () => {
    assert.equal(isLikelyBotUserAgent(""), true);
    assert.equal(isLikelyBotUserAgent("Googlebot/2.1 (+http://www.google.com/bot.html)"), true);
    assert.equal(isLikelyBotUserAgent("WhatsApp/2.24.0"), true);
    assert.equal(isLikelyBotUserAgent("curl/8.7.1"), true);
    assert.equal(isLikelyBotUserAgent("HeadlessChrome/120.0"), true);

    assert.equal(
      isLikelyBotUserAgent(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1"
      ),
      false
    );
    assert.equal(
      isLikelyBotUserAgent(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36"
      ),
      false
    );
  });

  it("ignores Next.js and browser prefetch requests", () => {
    assert.equal(isPrefetchRequest(new Headers({ "next-router-prefetch": "1" })), true);
    assert.equal(isPrefetchRequest(new Headers({ "sec-purpose": "prefetch" })), true);
    assert.equal(isPrefetchRequest(new Headers({ purpose: "prefetch" })), true);
    assert.equal(isPrefetchRequest(new Headers()), false);
  });

  it("computes calendar day keys in Asia/Jakarta (WIB)", () => {
    assert.equal(getJakartaDateKey(new Date("2026-12-23T16:59:59Z")), "2026-12-23");
    assert.equal(getJakartaDateKey(new Date("2026-12-23T17:00:00Z")), "2026-12-24");
  });

  it("normalizes OS/browser families and creates deterministic salted hashes without raw IPs", () => {
    const chromeMac =
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36";
    const safariIos =
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1";

    assert.equal(normalizeUserAgentFamily(chromeMac), "mac:chrome");
    assert.equal(normalizeUserAgentFamily(safariIos), "ios:safari");

    const h1 = computeVisitorHash({
      ip: "203.0.113.10",
      userAgent: chromeMac,
      productId: "prod-1",
      viewDate: "2026-12-24",
      salt: "test-salt",
    });
    const h2 = computeVisitorHash({
      ip: "203.0.113.10",
      userAgent: chromeMac,
      productId: "prod-1",
      viewDate: "2026-12-24",
      salt: "test-salt",
    });
    const hDifferentIp = computeVisitorHash({
      ip: "203.0.113.11",
      userAgent: chromeMac,
      productId: "prod-1",
      viewDate: "2026-12-24",
      salt: "test-salt",
    });
    const hDifferentBrowser = computeVisitorHash({
      ip: "203.0.113.10",
      userAgent: safariIos,
      productId: "prod-1",
      viewDate: "2026-12-24",
      salt: "test-salt",
    });
    const hDifferentDay = computeVisitorHash({
      ip: "203.0.113.10",
      userAgent: chromeMac,
      productId: "prod-1",
      viewDate: "2026-12-25",
      salt: "test-salt",
    });
    const hLocalCookieA = computeVisitorHash({
      ip: "local",
      cookieId: "0123456789abcdef0123456789abcdef",
      userAgent: chromeMac,
      productId: "prod-1",
      viewDate: "2026-12-24",
      salt: "test-salt",
    });
    const hLocalCookieB = computeVisitorHash({
      ip: "local",
      cookieId: "fedcba9876543210fedcba9876543210",
      userAgent: chromeMac,
      productId: "prod-1",
      viewDate: "2026-12-24",
      salt: "test-salt",
    });

    assert.equal(h1.length, 64);
    assert.equal(h1, h2);
    assert.equal(h1.includes("203.0.113.10"), false);
    assert.notEqual(h1, hDifferentIp);
    assert.notEqual(h1, hDifferentBrowser);
    assert.notEqual(h1, hDifferentDay);
    assert.notEqual(hLocalCookieA, hLocalCookieB);
  });

  it("extracts Cloudflare, forwarded, and real IP headers safely", () => {
    const cfReq = new Request("http://localhost:3000", {
      headers: { "cf-connecting-ip": "198.51.100.42", "x-forwarded-for": "10.0.0.1" },
    });
    assert.equal(getClientIp(cfReq), "198.51.100.42");

    const invalidReq = new Request("http://localhost:3000", {
      headers: { "cf-connecting-ip": "not-an-ip", "x-forwarded-for": "198.51.100.9, 10.0.0.2" },
    });
    assert.equal(getClientIp(invalidReq), "198.51.100.9");
  });

  it("formats view counts concisely for cards and badges", () => {
    assert.equal(formatViewCount(-5), "0");
    assert.equal(formatViewCount(0), "0");
    assert.equal(formatViewCount(42), "42");
    assert.equal(formatViewCount(999), "999");
    assert.match(formatViewCount(1250), /1[.,]3/);
  });
});
