"use client";

import { useState } from "react";
import { Check, Link as LinkIcon, WhatsappLogo } from "@phosphor-icons/react";
import { formatRupiah } from "@/lib/format";

export function ProductShareActions({
  title,
  price,
  slug,
}: {
  title: string;
  price: number;
  slug: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopyLink() {
    const url = `${window.location.origin}/produk/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  }

  function handleShareWa() {
    const url = `${window.location.origin}/produk/${slug}`;
    const text = `Lihat produk digital ini: ${title} (${formatRupiah(price)})\n${url}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-4">
      <button
        type="button"
        onClick={handleCopyLink}
        className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-100"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-600" weight="bold" />
            Link disalin
          </>
        ) : (
          <>
            <LinkIcon className="h-3.5 w-3.5" weight="bold" />
            Salin Link Produk
          </>
        )}
      </button>
      <button
        type="button"
        onClick={handleShareWa}
        className="inline-flex items-center gap-1.5 rounded-xl border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-800 transition-colors hover:bg-green-100"
      >
        <WhatsappLogo className="h-3.5 w-3.5" weight="fill" />
        Bagikan ke WA
      </button>
    </div>
  );
}
