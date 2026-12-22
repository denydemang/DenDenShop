import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  type AdminSessionPayload,
  signAdminSession,
  verifyAdminSession,
} from "./auth-token";

export { SESSION_COOKIE_NAME, signAdminSession, verifyAdminSession };
export type { AdminSessionPayload };

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAdminSession(token);
}

export async function requireAdminApi(): Promise<
  { session: AdminSessionPayload; error?: never } | { session?: never; error: NextResponse }
> {
  const session = await getAdminSession();
  if (!session) {
    return {
      error: NextResponse.json(
        { error: "Sesi admin tidak valid atau sudah berakhir." },
        { status: 401 }
      ),
    };
  }
  return { session };
}

export function isSecureCookie(req?: Request): boolean {
  if (process.env.FORCE_SECURE_COOKIE === "true") return true;
  if (process.env.FORCE_SECURE_COOKIE === "false") return false;
  if (req) {
    const proto = req.headers.get("x-forwarded-proto");
    if (proto) return proto.split(",")[0].trim() === "https";
    try {
      return new URL(req.url).protocol === "https:";
    } catch {
      return false;
    }
  }
  return process.env.NODE_ENV === "production";
}

export function attachSessionCookie(res: NextResponse, token: string, req?: Request): void {
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookie(req),
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export function clearSessionCookie(res: NextResponse, req?: Request): void {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookie(req),
    path: "/",
    maxAge: 0,
  });
}
