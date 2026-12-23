import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifyAdminSession } from "./lib/auth-token";
import { assertSameOrigin, sanitizeAdminNextPath } from "./lib/security";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api/") && MUTATING_METHODS.has(request.method)) {
    const csrfError = assertSameOrigin(request);
    if (csrfError) return csrfError;
    return NextResponse.next();
  }

  if (pathname === "/admin/login") {
    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (token) {
      const session = await verifyAdminSession(token);
      if (session) {
        return NextResponse.redirect(new URL("/admin", request.url));
      }
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/admin")) {
    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    const session = token ? await verifyAdminSession(token) : null;
    if (!session) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("next", sanitizeAdminNextPath(pathname));
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  // Exclude /api/admin/upload so Next.js proxy does not clone/truncate bodies at 10 MB;
  // that route enforces assertSameOrigin, requireAdminApi, rate limits, and size limits directly.
  matcher: ["/admin/:path*", "/api/((?!admin/upload/?$).*)"],
};
