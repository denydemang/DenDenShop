import crypto from "node:crypto";

export const VISITOR_COOKIE_NAME = "dds_vid";
const VISITOR_COOKIE_PATTERN = /^[a-f0-9]{32}$/;

const BOT_UA_PATTERN =
  /\b(bot|crawl|spider|slurp|mediapartners|facebookexternalhit|facebot|twitterbot|whatsapp|telegrambot|discordbot|linkedinbot|embedly|pinterest|lighthouse|pagespeed|headlesschrome|phantomjs|puppeteer|playwright|selenium|curl|wget|python-requests|python-urllib|go-http-client|java\/|axios|undici|node-fetch|uptime|pingdom|datadog|statuscake|monitor)\b/i;

export function isLikelyBotUserAgent(userAgent: string | null | undefined): boolean {
  const ua = userAgent?.trim() || "";
  if (!ua) return true;
  return BOT_UA_PATTERN.test(ua);
}

export function isPrefetchRequest(headers: Headers): boolean {
  if (headers.get("next-router-prefetch") === "1") return true;
  const purpose = (
    headers.get("sec-purpose") ||
    headers.get("purpose") ||
    headers.get("x-purpose") ||
    ""
  ).toLowerCase();
  return purpose.includes("prefetch") || purpose.includes("preview");
}

export function getJakartaDateKey(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

export function normalizeUserAgentFamily(userAgent: string | null | undefined): string {
  const ua = (userAgent || "").toLowerCase();
  const os = ua.includes("iphone")
    ? "ios"
    : ua.includes("ipad")
    ? "ipados"
    : ua.includes("android")
    ? "android"
    : ua.includes("mac os")
    ? "mac"
    : ua.includes("windows")
    ? "win"
    : ua.includes("linux")
    ? "linux"
    : "other";

  const browser = ua.includes("edg/")
    ? "edge"
    : ua.includes("opr/") || ua.includes("opera")
    ? "opera"
    : ua.includes("firefox/")
    ? "firefox"
    : ua.includes("chrome/") || ua.includes("crios/")
    ? "chrome"
    : ua.includes("safari/")
    ? "safari"
    : "other";

  return `${os}:${browser}`;
}

export function isValidVisitorCookie(raw: string | null | undefined): raw is string {
  return typeof raw === "string" && VISITOR_COOKIE_PATTERN.test(raw);
}

export function generateVisitorCookieId(): string {
  return crypto.randomBytes(16).toString("hex");
}

export function computeVisitorHash(params: {
  ip: string;
  cookieId?: string | null;
  userAgent: string | null | undefined;
  productId: string;
  viewDate: string;
  salt?: string;
}): string {
  const identity =
    params.ip && params.ip !== "local"
      ? `ip:${params.ip}`
      : isValidVisitorCookie(params.cookieId)
      ? `vid:${params.cookieId}`
      : "ip:local";

  const uaFamily = normalizeUserAgentFamily(params.userAgent);
  const salt =
    params.salt ||
    process.env.VIEW_HASH_SALT ||
    process.env.SESSION_SECRET ||
    "dendenshop-product-view-v1";

  return crypto
    .createHmac("sha256", salt)
    .update(`${params.productId}|${params.viewDate}|${identity}|${uaFamily}`)
    .digest("hex");
}
