export const MAX_CATALOG_VIDEOS = 4;

export interface VideoSourceInfo {
  kind: "html5" | "youtube" | "vimeo";
  url: string;
  embedUrl?: string;
  mimeType?: "video/mp4" | "video/webm" | "video/ogg";
  label: string;
}

function extractYoutubeId(parsed: URL): string | null {
  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  if (host === "youtu.be") {
    const id = parsed.pathname.slice(1).split("/")[0];
    return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
  }
  if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
    if (parsed.pathname === "/watch") {
      const id = parsed.searchParams.get("v") || "";
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    const match = parsed.pathname.match(/^\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]{11})(?:\/|$)/);
    return match ? match[1] : null;
  }
  return null;
}

function extractVimeoId(parsed: URL): string | null {
  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  if (host === "vimeo.com") {
    const match = parsed.pathname.match(/^\/(\d{6,12})(?:\/|$)/);
    return match ? match[1] : null;
  }
  if (host === "player.vimeo.com") {
    const match = parsed.pathname.match(/^\/video\/(\d{6,12})(?:\/|$)/);
    return match ? match[1] : null;
  }
  return null;
}

export function getVideoSourceInfo(rawUrl: string): VideoSourceInfo | null {
  const trimmed = rawUrl.trim();
  if (!trimmed || /[\r\n\t\0]/.test(trimmed)) return null;

  if (/^\/(api\/uploads|catalog)\/[a-zA-Z0-9_-]+\.(mp4|webm|ogg)$/.test(trimmed)) {
    const lower = trimmed.toLowerCase();
    const mimeType = lower.endsWith(".webm")
      ? "video/webm"
      : lower.endsWith(".ogg")
      ? "video/ogg"
      : "video/mp4";
    return {
      kind: "html5",
      url: trimmed,
      mimeType,
      label: lower.endsWith(".webm") ? "WebM" : "MP4",
    };
  }

  if (!trimmed.startsWith("https://") && !trimmed.startsWith("http://")) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.username || parsed.password) return null;

  const ytId = extractYoutubeId(parsed);
  if (ytId) {
    return {
      kind: "youtube",
      url: trimmed,
      embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}?rel=0&modestbranding=1`,
      label: "YouTube",
    };
  }

  const vimeoId = extractVimeoId(parsed);
  if (vimeoId) {
    return {
      kind: "vimeo",
      url: trimmed,
      embedUrl: `https://player.vimeo.com/video/${vimeoId}`,
      label: "Vimeo",
    };
  }

  const pathLower = parsed.pathname.toLowerCase();
  if (pathLower.endsWith(".mp4") || pathLower.endsWith(".webm") || pathLower.endsWith(".ogg")) {
    const mimeType = pathLower.endsWith(".webm")
      ? "video/webm"
      : pathLower.endsWith(".ogg")
      ? "video/ogg"
      : "video/mp4";
    return {
      kind: "html5",
      url: trimmed,
      mimeType,
      label: pathLower.endsWith(".webm") ? "WebM" : "MP4",
    };
  }

  return null;
}

export function isValidVideoUrl(url: string): boolean {
  return getVideoSourceInfo(url) !== null;
}

export function parseCatalogVideos(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return Array.from(
      new Set(
        raw
          .filter((item): item is string => typeof item === "string")
          .map((item) => item.trim())
          .filter((item) => isValidVideoUrl(item))
      )
    ).slice(0, MAX_CATALOG_VIDEOS);
  }
  if (typeof raw !== "string" || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    return parseCatalogVideos(parsed);
  } catch {
    return [];
  }
}

export function serializeCatalogVideos(videos: string[]): string {
  return JSON.stringify(parseCatalogVideos(videos));
}
