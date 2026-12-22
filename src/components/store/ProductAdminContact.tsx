"use client";

import { useMemo, useState } from "react";
import { ChatText, PaperPlaneTilt, WhatsappLogo } from "@phosphor-icons/react";
import {
  buildProductInquiryMessage,
  buildProductInquiryUrl,
  formatWhatsappDisplay,
} from "@/lib/whatsapp";

const QUICK_TOPICS = [
  "Detail & isi file produk",
  "Cek ketersediaan stok",
  "Cara bayar via QRIS",
  "Bantuan / permintaan khusus",
];

export function ProductAdminContact({
  storeName,
  adminWhatsapp,
  productTitle,
  price,
  stock,
  slug,
  compact = false,
}: {
  storeName: string;
  adminWhatsapp: string;
  productTitle: string;
  price: number;
  stock: number | null;
  slug: string;
  compact?: boolean;
}) {
  const defaultTopic = stock === 0 ? QUICK_TOPICS[1] : QUICK_TOPICS[0];
  const [selectedTopic, setSelectedTopic] = useState(defaultTopic);
  const [question, setQuestion] = useState("");

  const previewMessage = useMemo(
    () =>
      buildProductInquiryMessage({
        storeName,
        adminWhatsapp,
        productTitle,
        price,
        stock,
        topic: selectedTopic,
        customQuestion: question,
      }),
    [storeName, adminWhatsapp, productTitle, price, stock, selectedTopic, question]
  );

  function handleOpenWhatsapp() {
    const productUrl =
      typeof window !== "undefined" ? `${window.location.origin}/produk/${slug}` : undefined;
    const url = buildProductInquiryUrl({
      storeName,
      adminWhatsapp,
      productTitle,
      price,
      stock,
      productUrl,
      topic: selectedTopic,
      customQuestion: question,
    });
    window.open(url, "_blank", "noopener,noreferrer");
  }

  return (
    <div
      className={`rounded-2xl border border-green-200/90 bg-green-50/55 ${
        compact ? "p-3.5 space-y-2.5" : "p-4 space-y-3"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-green-500" />
          </span>
          <p className="text-xs font-bold text-zinc-900">
            {stock === 0 ? "Tanya Restock ke Admin" : "Tanya Admin tentang Produk Ini"}
          </p>
        </div>
        <span className="font-mono text-[11px] font-semibold text-green-800">
          {formatWhatsappDisplay(adminWhatsapp)}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {QUICK_TOPICS.map((topic) => {
          const active = selectedTopic === topic;
          return (
            <button
              key={topic}
              type="button"
              onClick={() => setSelectedTopic(topic)}
              aria-pressed={active}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                active
                  ? "border-green-700 bg-green-700 text-white"
                  : "border-green-200 bg-white text-green-900 hover:bg-green-100/70"
              }`}
            >
              {topic}
            </button>
          );
        })}
      </div>

      {!compact && (
        <>
          <div className="flex items-start gap-2 rounded-xl border border-green-200/80 bg-white px-3 py-2">
            <ChatText className="mt-0.5 h-4 w-4 shrink-0 text-green-700" />
            <input
              type="text"
              aria-label="Pertanyaan singkat untuk admin"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Tulis pertanyaan singkat (opsional)..."
              className="w-full bg-transparent text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
            />
          </div>

          <div className="rounded-xl border border-zinc-200/70 bg-white/85 px-3 py-2 text-[11px] leading-relaxed text-zinc-600">
            <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-zinc-400">
              Preview pesan WhatsApp
            </p>
            <p className="line-clamp-3 whitespace-pre-line font-mono text-[10.5px] text-zinc-700">
              {previewMessage}
            </p>
          </div>
        </>
      )}

      <button
        type="button"
        onClick={handleOpenWhatsapp}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-green-700"
      >
        <WhatsappLogo className="h-4 w-4" weight="fill" />
        <span>Chat Admin via WhatsApp</span>
        <PaperPlaneTilt className="h-3.5 w-3.5" weight="bold" />
      </button>
    </div>
  );
}
