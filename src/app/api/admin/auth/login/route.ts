import { NextRequest, NextResponse } from "next/server";
import { attachSessionCookie, signAdminSession, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { assertSameOrigin, getClientIp, readJsonWithLimit } from "@/lib/security";
import { loginSchema } from "@/lib/validators";

// Valid bcrypt hash used for dummy comparison to equalize timing when email does not exist
const DUMMY_PASSWORD_HASH =
  "$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";

const LOGIN_WINDOW_MS = 15 * 60 * 1000;

export async function POST(req: NextRequest) {
  const csrfError = assertSameOrigin(req);
  if (csrfError) return csrfError;

  const ip = getClientIp(req);
  const ipLimit = checkRateLimit(`login:ip:${ip}`, 12, LOGIN_WINDOW_MS);
  if (!ipLimit.allowed) {
    return rateLimitResponse(
      ipLimit.retryAfterSeconds,
      "Terlalu banyak percobaan login. Silakan coba lagi nanti."
    );
  }

  const parsedBody = await readJsonWithLimit(req, 4096);
  if (parsedBody.error) return parsedBody.error;

  const parsed = loginSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Email dan password wajib diisi." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const accountLimit = checkRateLimit(`login:acc:${ip}:${email}`, 5, LOGIN_WINDOW_MS);
  if (!accountLimit.allowed) {
    return rateLimitResponse(
      accountLimit.retryAfterSeconds,
      "Akun sementara dikunci karena terlalu banyak percobaan gagal."
    );
  }

  const admin = await prisma.adminUser.findUnique({ where: { email } });
  const hashToCompare = admin?.passwordHash ?? DUMMY_PASSWORD_HASH;
  const valid = await verifyPassword(parsed.data.password, hashToCompare);

  if (!admin || !valid) {
    return NextResponse.json(
      { error: "Email atau password salah." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  const token = await signAdminSession({
    sub: admin.id,
    email: admin.email,
    name: admin.name,
  });

  const res = NextResponse.json(
    { admin: { id: admin.id, email: admin.email, name: admin.name } },
    { headers: { "Cache-Control": "no-store" } }
  );
  attachSessionCookie(res, token, req);
  return res;
}
