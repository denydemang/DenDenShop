"use client";

import { useEffect, useRef, useState } from "react";
import { Eye } from "@phosphor-icons/react";
import { formatViewCount } from "@/lib/format";

export function ProductViewTracker({
  productId,
  initialViewCount,
  label = "dilihat",
  hidden = false,
  onCountChange,
}: {
  productId: string;
  initialViewCount: number;
  label?: string;
  hidden?: boolean;
  onCountChange?: (productId: string, nextCount: number) => void;
}) {
  const [tracked, setTracked] = useState<{ productId: string; count: number } | null>(null);
  const trackedIdRef = useRef<string | null>(null);
  const onCountChangeRef = useRef(onCountChange);

  useEffect(() => {
    onCountChangeRef.current = onCountChange;
  }, [onCountChange]);

  useEffect(() => {
    if (trackedIdRef.current === productId) return;
    trackedIdRef.current = productId;

    const controller = new AbortController();

    async function recordView() {
      try {
        const res = await fetch(`/api/products/${productId}/view`, {
          method: "POST",
          signal: controller.signal,
          credentials: "same-origin",
        });
        if (!res.ok) return;
        const json = (await res.json()) as { viewCount?: number };
        if (typeof json.viewCount === "number" && Number.isFinite(json.viewCount)) {
          const next = json.viewCount;
          setTracked((prev) => ({
            productId,
            count: prev && prev.productId === productId ? Math.max(prev.count, next) : next,
          }));
          onCountChangeRef.current?.(productId, next);
        }
      } catch {
        // Ignore aborted or transient view tracking errors
      }
    }

    void recordView();

    return () => {
      controller.abort();
    };
  }, [productId]);

  if (hidden) return null;

  const count = Math.max(
    initialViewCount,
    tracked && tracked.productId === productId ? tracked.count : 0
  );

  return (
    <span
      title={`${count.toLocaleString("id-ID")} pengunjung unik (dihitung per hari)`}
      className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-700 tabular-nums"
    >
      <Eye className="h-3.5 w-3.5 text-zinc-500" weight="bold" />
      <span className="font-mono font-semibold">{formatViewCount(count)}</span>
      <span>{label}</span>
    </span>
  );
}
