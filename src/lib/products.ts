import { getVideoSourceInfo, parseCatalogVideos } from "./videos";

export const MAX_GALLERY_IMAGES = 8;

export function isValidProductImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || /[\r\n\t\0]/.test(trimmed)) return false;
  if (/^\/api\/uploads\/[a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp|gif)$/.test(trimmed)) {
    return true;
  }
  if (/^\/catalog\/[a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp|gif|svg)$/.test(trimmed)) {
    return true;
  }
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
      if (parsed.username || parsed.password) return false;
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export function parseGalleryImages(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return Array.from(
      new Set(
        raw
          .filter((item): item is string => typeof item === "string")
          .map((item) => item.trim())
          .filter((item) => isValidProductImageUrl(item))
      )
    ).slice(0, MAX_GALLERY_IMAGES);
  }
  if (typeof raw !== "string" || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    return parseGalleryImages(parsed);
  } catch {
    return [];
  }
}

export function serializeGalleryImages(images: string[]): string {
  return JSON.stringify(parseGalleryImages(images));
}

export interface ProductMediaItem {
  url: string;
  label: string;
  kind: "thumbnail" | "catalog" | "video";
  posterUrl?: string | null;
  videoKind?: "html5" | "youtube" | "vimeo";
  embedUrl?: string;
  mimeType?: "video/mp4" | "video/webm" | "video/ogg";
}

export function buildProductMediaList(
  imageUrl: string | null,
  galleryImages: string[],
  catalogVideos: string[] = []
): ProductMediaItem[] {
  const items: ProductMediaItem[] = [];
  const seen = new Set<string>();
  const poster = imageUrl?.trim() || null;

  if (poster) {
    items.push({ url: poster, label: "Thumbnail", kind: "thumbnail" });
    seen.add(poster);
  }

  let catalogIndex = 1;
  for (const rawUrl of galleryImages) {
    const url = rawUrl.trim();
    if (!url || seen.has(url)) continue;
    items.push({ url, label: `Katalog ${catalogIndex}`, kind: "catalog" });
    seen.add(url);
    catalogIndex += 1;
  }

  let videoIndex = 1;
  for (const rawUrl of catalogVideos) {
    const info = getVideoSourceInfo(rawUrl);
    if (!info || seen.has(info.url)) continue;
    items.push({
      url: info.url,
      label: `Video ${videoIndex}`,
      kind: "video",
      posterUrl: poster,
      videoKind: info.kind,
      embedUrl: info.embedUrl,
      mimeType: info.mimeType,
    });
    seen.add(info.url);
    videoIndex += 1;
  }

  return items;
}

export function serializeProduct<T extends { galleryImages: string; catalogVideos?: string }>(
  product: T
): Omit<T, "galleryImages" | "catalogVideos"> & {
  galleryImages: string[];
  catalogVideos: string[];
} {
  return {
    ...product,
    galleryImages: parseGalleryImages(product.galleryImages),
    catalogVideos: parseCatalogVideos(product.catalogVideos ?? "[]"),
  };
}
