"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowSquareOut,
  ChatCircleDots,
  WhatsappLogo,
  X,
} from "@phosphor-icons/react";
import {
  buildGameRequestMessage,
  buildGeneralAdminMessage,
  buildWhatsappUrl,
  formatWhatsappDisplay,
} from "@/lib/whatsapp";

const SUPPORT_OPTIONS = [
  {
    label: "Request game lain (3 hari)",
    kind: "request" as const,
    topic: "Request game lain",
  },
  {
    label: "Tanya rekomendasi produk",
    kind: "general" as const,
    topic: "Rekomendasi produk yang sesuai kebutuhan saya",
  },
  {
    label: "Bantuan scan & bayar QRIS",
    kind: "general" as const,
    topic: "Cara scan dan pembayaran QRIS",
  },
  {
    label: "Konfirmasi / cek pesanan",
    kind: "general" as const,
    topic: "Cek status konfirmasi pembayaran pesanan saya",
  },
];

export function FloatingAdminContact({
  storeName,
  adminWhatsapp,
}: {
  storeName: string;
  adminWhatsapp: string;
}) {
  const [open, setOpen] = useState(false);
  const reduceMotion = useReducedMotion();

  const directUrl = buildWhatsappUrl(
    adminWhatsapp,
    buildGeneralAdminMessage(storeName)
  );

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2.5">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 420, damping: 30 }}
            className="w-72 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2 bg-green-700 px-4 py-3 text-white">
              <div>
                <p className="text-sm font-bold">Hubungi Admin</p>
                <p className="font-mono text-[11px] text-green-100">
                  {formatWhatsappDisplay(adminWhatsapp)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup widget hubungi admin"
                className="rounded-lg p-1 text-green-100 hover:bg-green-600 hover:text-white"
              >
                <X className="h-4 w-4" weight="bold" />
              </button>
            </div>

            <div className="space-y-2 p-3.5">
              <p className="text-[11px] text-zinc-500">
                Pilih topik atau langsung mulai chat ke WhatsApp admin {storeName}:
              </p>

              <div className="space-y-1.5">
                {SUPPORT_OPTIONS.map((option) => (
                  <a
                    key={option.label}
                    href={buildWhatsappUrl(
                      adminWhatsapp,
                      option.kind === "request"
                        ? buildGameRequestMessage(storeName)
                        : buildGeneralAdminMessage(storeName, option.topic)
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-800 transition-colors hover:border-green-300 hover:bg-green-50 hover:text-green-900"
                  >
                    <span>{option.label}</span>
                    <ArrowSquareOut className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                  </a>
                ))}
              </div>

              <a
                href={directUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-green-700"
              >
                <WhatsappLogo className="h-4 w-4" weight="fill" />
                Chat Langsung Admin
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        whileHover={reduceMotion ? undefined : { scale: 1.04 }}
        whileTap={reduceMotion ? undefined : { scale: 0.96 }}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? "Tutup menu chat admin" : "Hubungi Admin via WhatsApp"}
        className="inline-flex items-center gap-2 rounded-full bg-green-600 px-4 py-3 text-sm font-bold text-white shadow-lg transition-colors hover:bg-green-700"
      >
        {open ? (
          <X className="h-5 w-5" weight="bold" />
        ) : (
          <WhatsappLogo className="h-5 w-5" weight="fill" />
        )}
        <span className="hidden sm:inline">{open ? "Tutup" : "Tanya Admin"}</span>
        {!open && <ChatCircleDots className="h-4 w-4 sm:hidden" weight="bold" />}
      </motion.button>
    </div>
  );
}
