import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { NextRequest } from "next/server";
import { config as proxyConfig } from "../src/proxy";
import { POST as uploadPost } from "../src/app/api/admin/upload/route";

function matchesProxyPath(pathname: string): boolean {
  return proxyConfig.matcher.some((pattern) => {
    const regexStr = pattern
      .replace("/:path*", "(?:/.*)?")
      .replace(/\.\*/g, ".*");
    return new RegExp(`^${regexStr}$`).test(pathname);
  });
}

describe("Upload route proxy bypass & CSRF parity", () => {
  it("excludes /api/admin/upload from proxy body cloning while protecting other routes", () => {
    assert.equal(matchesProxyPath("/api/admin/upload"), false);
    assert.equal(matchesProxyPath("/api/admin/upload/"), false);

    assert.equal(matchesProxyPath("/api/admin/upload-other"), true);
    assert.equal(matchesProxyPath("/api/admin/products"), true);
    assert.equal(matchesProxyPath("/api/admin/auth/login"), true);
    assert.equal(matchesProxyPath("/api/orders"), true);
    assert.equal(matchesProxyPath("/admin"), true);
    assert.equal(matchesProxyPath("/admin/produk"), true);
  });

  it("still blocks cross-origin POST requests directly inside /api/admin/upload", async () => {
    const req = new NextRequest("http://localhost:3000/api/admin/upload", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "https://evil.example",
      },
    });
    const res = await uploadPost(req);
    assert.equal(res.status, 403);
    const body = (await res.json()) as { error?: string };
    assert.match(body.error ?? "", /CSRF|lintas asal/i);
  });
});
