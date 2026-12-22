"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { QrCode, ShoppingBag, WhatsappLogo } from "@phosphor-icons/react";

const FLOW_STEPS = [
  {
    id: "cart",
    label: "1. Pilih Produk",
    short: "Bisa multi-item",
    detail: "Tambahkan beberapa produk digital ke keranjang, cek preview katalog, dan atur jumlah sesuai stok.",
    Icon: ShoppingBag,
    accent: "text-teal-700",
    activeBg: "bg-teal-50 border-teal-200",
  },
  {
    id: "qris",
    label: "2. Scan QRIS",
    short: "Nominal pas otomatis",
    detail: "Sistem mengubah QRIS statis toko menjadi QRIS dinamis sesuai total belanja tanpa biaya tambahan.",
    Icon: QrCode,
    accent: "text-teal-700",
    activeBg: "bg-teal-50 border-teal-200",
  },
  {
    id: "wa",
    label: "3. Konfirmasi WA",
    short: "Detail terisi rapi",
    detail: "Setelah bayar, klik konfirmasi untuk langsung membuka WhatsApp admin beserta invoice dan daftar item.",
    Icon: WhatsappLogo,
    accent: "text-green-600",
    activeBg: "bg-green-50 border-green-200",
  },
];

export function HeroShowcase({
  storeName,
  tagline,
  productCount,
  categoryCount,
}: {
  storeName: string;
  tagline: string;
  productCount: number;
  categoryCount: number;
}) {
  const [activeId, setActiveId] = useState(FLOW_STEPS[0].id);
  const reduceMotion = useReducedMotion();
  const activeStep = FLOW_STEPS.find((s) => s.id === activeId) ?? FLOW_STEPS[0];

  return (
    <motion.section
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="rounded-3xl border border-zinc-200/90 bg-white p-6 shadow-xs sm:p-8"
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-xl">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-teal-100 bg-teal-50/80 px-3 py-1 text-[11px] font-semibold text-teal-800">
            <span className="h-1.5 w-1.5 rounded-full bg-teal-600" />
            <span>
              {productCount} produk digital siap pakai dalam {categoryCount} kategori
            </span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-4xl">
            {storeName}
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-zinc-600 sm:text-base">
            {tagline ||
              "Pilih produk digital, bayar nominal pas lewat QRIS dinamis, lalu konfirmasi langsung ke WhatsApp admin."}
          </p>
        </div>

        <div className="w-full space-y-2.5 lg:w-[460px]">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {FLOW_STEPS.map((step) => {
              const Icon = step.Icon;
              const isActive = step.id === activeId;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setActiveId(step.id)}
                  className={`relative flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left text-xs transition-colors ${
                    isActive
                      ? step.activeBg
                      : "border-zinc-100 bg-zinc-50 hover:border-zinc-200 hover:bg-zinc-100/70"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${step.accent}`}
                    weight={step.id === "wa" ? "fill" : "bold"}
                  />
                  <div className="min-w-0">
                    <p className="truncate font-bold text-zinc-900">{step.label}</p>
                    <p className="truncate text-[11px] text-zinc-500">{step.short}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="min-h-[54px] rounded-2xl border border-zinc-200/80 bg-zinc-50/70 px-4 py-3 text-xs leading-relaxed text-zinc-600">
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={activeStep.id}
                initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
              >
                {activeStep.detail}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
