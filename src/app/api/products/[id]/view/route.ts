import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  computeVisitorHash,
  generateVisitorCookieId,
  getJakartaDateKey,
  isLikelyBotUserAgent,
  isPrefetchRequest,
  isValidVisitorCookie,
  VISITOR_COOKIE_NAME,
} from "@/lib/product-views";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { assertSameOrigin, getClientIp } from "@/lib/security";

function isUniqueConstraintError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: string }).code === "P2002"
  );
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const csrfError = assertSameOrigin(req);
  if (csrfError) return csrfError;

  const { id } = await context.params;
  if (!id || id.length > 64 || !/^[a-zA-Z0-9_-]+$/.test(id)) {
    return NextResponse.json({ error: "ID produk tidak valid." }, { status: 400 });
  }

  const ip = getClientIp(req);
  const limit = checkRateLimit(`product-view:${ip}`, 60, 60 * 1000);
  if (!limit.allowed) {
    return rateLimitResponse(limit.retryAfterSeconds, "Terlalu banyak permintaan.");
  }

  const product = await prisma.product.findFirst({
    where: { id, isActive: true },
    select: { id: true, viewCount: true },
  });
  if (!product) {
    return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });
  }

  const userAgent = req.headers.get("user-agent");
  if (isPrefetchRequest(req.headers) || isLikelyBotUserAgent(userAgent)) {
    return NextResponse.json(
      { viewCount: product.viewCount, counted: false },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const existingVid = req.cookies.get(VISITOR_COOKIE_NAME)?.value;
  let newCookieVid: string | null = null;
  let effectiveVid: string | null = isValidVisitorCookie(existingVid) ? existingVid : null;

  if (ip === "local" && !effectiveVid) {
    newCookieVid = generateVisitorCookieId();
    effectiveVid = newCookieVid;
  }

  const viewDate = getJakartaDateKey();
  const visitorHash = computeVisitorHash({
    ip,
    cookieId: effectiveVid,
    userAgent,
    productId: product.id,
    viewDate,
  });

  let viewCount = product.viewCount;
  let counted = false;

  try {
    viewCount = await prisma.$transaction(async (tx) => {
      await tx.productView.create({
        data: {
          productId: product.id,
          visitorHash,
          viewDate,
        },
      });
      const updated = await tx.product.update({
        where: { id: product.id },
        data: { viewCount: { increment: 1 } },
        select: { viewCount: true },
      });
      return updated.viewCount;
    });
    counted = true;
  } catch (err) {
    if (!isUniqueConstraintError(err)) {
      console.error("[product-views] failed to record view:", err);
      return NextResponse.json(
        { error: "Gagal mencatat kunjungan produk." },
        { status: 500 }
      );
    }
    const latest = await prisma.product.findUnique({
      where: { id: product.id },
      select: { viewCount: true },
    });
    viewCount = latest?.viewCount ?? product.viewCount;
  }

  const res = NextResponse.json(
    { viewCount, counted },
    { headers: { "Cache-Control": "no-store" } }
  );

  if (newCookieVid) {
    const isHttps =
      req.headers.get("x-forwarded-proto")?.includes("https") ||
      req.nextUrl.protocol === "https:";
    res.cookies.set(VISITOR_COOKIE_NAME, newCookieVid, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }

  return res;
}
