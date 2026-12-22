"use client";

import { useState } from "react";
import { ArrowSquareOut, WarningCircle } from "@phosphor-icons/react";
import type { ProductMediaItem } from "@/lib/products";

export function ProductVideoPlayer({
  item,
  title,
  className = "h-full w-full",
}: {
  item: ProductMediaItem;
  title: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if ((item.videoKind === "youtube" || item.videoKind === "vimeo") && item.embedUrl) {
    return (
      <div className={`relative overflow-hidden bg-zinc-950 ${className}`}>
        <iframe
          src={item.embedUrl}
          title={`${title} - ${item.label}`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          loading="lazy"
          className="h-full w-full border-0"
        />
      </div>
    );
  }

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-zinc-950 p-6 text-center text-white ${className}`}
      >
        <WarningCircle className="h-8 w-8 text-amber-400" />
        <p className="text-xs font-semibold">
          Browser Anda tidak dapat memutar format video ini secara langsung.
        </p>
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-500"
        >
          <span>Buka / Unduh Video</span>
          <ArrowSquareOut className="h-3.5 w-3.5" />
        </a>
      </div>
    );
  }

  return (
    <video
      key={item.url}
      controls
      playsInline
      preload="metadata"
      poster={item.posterUrl || undefined}
      onError={() => setFailed(true)}
      className={`bg-zinc-950 object-contain ${className}`}
    >
      <source src={item.url} type={item.mimeType || "video/mp4"} />
      <track kind="captions" />
      Browser Anda tidak mendukung pemutaran video HTML5.{" "}
      <a href={item.url} target="_blank" rel="noopener noreferrer">
        Unduh video di sini.
      </a>
    </video>
  );
}
