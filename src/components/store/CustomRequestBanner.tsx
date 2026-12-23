"use client";

import { motion, useReducedMotion } from "motion/react";
import {
  ArrowSquareOut,
  Clock,
  GameController,
  WhatsappLogo,
} from "@phosphor-icons/react";
import { buildGameRequestMessage, buildWhatsappUrl } from "@/lib/whatsapp";

export function CustomRequestBanner({
  storeName,
  adminWhatsapp,
}: {
  storeName: string;
  adminWhatsapp: string;
}) {
  const reduceMotion = useReducedMotion();
  const requestUrl = buildWhatsappUrl(
    adminWhatsapp,
    buildGameRequestMessage(storeName)
  );

  return (
    <motion.section
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.05, ease: "easeOut" }}
      aria-label="Informasi request game lewat admin"
      className="rounded-3xl border border-teal-800/30 bg-teal-800 p-5 text-white shadow-sm sm:p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div className="flex items-start gap-3.5 sm:items-center">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-700 text-teal-100 ring-1 ring-teal-500/40">
            <GameController className="h-6 w-6" weight="fill" />
          </span>
          <div className="min-w-0">
            <span className="mb-1.5 inline-flex items-center gap-1.5 rounded-full bg-teal-950/45 px-2.5 py-0.5 text-[11px] font-semibold text-teal-100 ring-1 ring-teal-400/30">
              <Clock className="h-3 w-3 shrink-0" weight="bold" />
              <span>Pengerjaan 3 hari</span>
            </span>
            <h2 className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
              Mau Game Lain? Bisa Request lewat Admin
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-teal-50/90 sm:text-sm">
              Game yang kamu cari belum ada di katalog? Kirim judulnya lewat WhatsApp, admin siap memproses dengan estimasi pengerjaan 3 hari.
            </p>
          </div>
        </div>

        <a
          href={requestUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-xs font-extrabold text-teal-950 shadow-sm transition-colors hover:bg-teal-50 sm:text-sm"
        >
          <WhatsappLogo className="h-4 w-4 shrink-0 text-green-600" weight="fill" />
          <span>Request Game via WhatsApp</span>
          <ArrowSquareOut className="h-3.5 w-3.5 shrink-0 text-teal-700" weight="bold" />
        </a>
      </div>
    </motion.section>
  );
}
