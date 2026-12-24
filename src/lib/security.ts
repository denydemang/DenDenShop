import { NextResponse } from "next/server";

const IPV4_OR_IPV6 = /^[a-fA-F0-9:.]{3,45}$/;

export function getClientIp(req: Request): string {
  const cfIp = req.headers.get("cf-connecting-ip")?.trim() || "";
  if (IPV4_OR_IPV6.test(cfIp)) return cfIp;
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim() || "";
    if (IPV4_OR_IPV6.test(first)) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim() || "";
  if (IPV4_OR_IPV6.test(realIp)) return realIp;
  return "local";
}

function getExpectedHosts(req: Request): Set<string> {
  const hosts = new Set<string>();
  const hostHeader = req.headers.get("host")?.split(",")[0]?.trim().toLowerCase();
  const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim().toLowerCase();
  if (hostHeader) hosts.add(hostHeader);
  if (forwardedHost) hosts.add(forwardedHost);

  const appOrigin = process.env.APP_ORIGIN?.trim();
  if (appOrigin) {
    try {
      hosts.add(new URL(appOrigin).host.toLowerCase());
    } catch {
      // Ignore malformed APP_ORIGIN
    }
  }
  return hosts;
}

export function isSafeSameOrigin(req: Request): boolean {
  const secFetchSite = req.headers.get("sec-fetch-site")?.trim().toLowerCase();
  if (secFetchSite === "cross-site") {
    return false;
  }

  const origin = req.headers.get("origin")?.trim();
  const referer = req.headers.get("referer")?.trim();
  if (!origin && !referer) {
    // Non-browser API clients (curl, health probes, server-to-server)
    return true;
  }

  const expectedHosts = getExpectedHosts(req);
  if (expectedHosts.size === 0) return false;

  const source = origin || referer || "";
  try {
    const parsedHost = new URL(source).host.toLowerCase();
    return expectedHosts.has(parsedHost);
  } catch {
    return false;
  }
}

export function assertSameOrigin(req: Request): NextResponse | null {
  if (!isSafeSameOrigin(req)) {
    return NextResponse.json(
      { error: "Permintaan lintas asal (CSRF) ditolak." },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    );
  }
  return null;
}

export async function readJsonWithLimit(
  req: Request,
  maxBytes = 65_536
): Promise<{ data?: unknown; error?: NextResponse }> {
  const contentLength = Number(req.headers.get("content-length") || "0");
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    return {
      error: NextResponse.json(
        { error: "Ukuran payload terlalu besar." },
        { status: 413 }
      ),
    };
  }

  try {
    const text = await req.text();
    if (text.length > maxBytes) {
      return {
        error: NextResponse.json(
          { error: "Ukuran payload terlalu besar." },
          { status: 413 }
        ),
      };
    }
    return { data: JSON.parse(text) };
  } catch {
    return {
      error: NextResponse.json(
        { error: "Format JSON tidak valid." },
        { status: 400 }
      ),
    };
  }
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 7) return "***";
  return `${digits.slice(0, 5)}${"*".repeat(Math.max(3, digits.length - 8))}${digits.slice(-3)}`;
}

export function maskEmail(email: string | null): string | null {
  if (!email) return null;
  const atIndex = email.indexOf("@");
  if (atIndex <= 0) return "***";
  const local = email.slice(0, atIndex);
  const domain = email.slice(atIndex + 1);
  return `${local.slice(0, 1)}***@${domain}`;
}

export function sanitizeAdminNextPath(raw: string | null | undefined): string {
  if (!raw) return "/admin";
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith("/admin") ||
    trimmed.startsWith("/admin/login") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    /[\r\n\t\0]/.test(trimmed)
  ) {
    return "/admin";
  }
  return trimmed;
}

export function isValidInvoiceCode(code: string): boolean {
  return /^DDS-\d{8}-[A-Z0-9]{5,12}$/.test(code);
}
