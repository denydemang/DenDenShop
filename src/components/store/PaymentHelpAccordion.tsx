"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CaretDown } from "@phosphor-icons/react";

const HELP_ITEMS = [
  {
    id: "scan",
    title: "Cara bayar lewat e-wallet atau mobile banking",
    body: "Buka aplikasi BCA/Mandiri/BRI/GoPay/DANA/OVO/ShopeePay, pilih menu Scan QRIS, lalu arahkan kamera ke kode QR di atas. Nominal tagihan akan otomatis terisi pas tanpa perlu diketik manual.",
  },
  {
    id: "gallery",
    title: "Membuka halaman ini dari HP yang sama?",
    body: "Klik tombol \"Download Gambar QRIS\" untuk menyimpan gambar ke galeri ponsel Anda. Kemudian buka menu Scan QRIS di aplikasi pembayaran dan pilih ikon galeri untuk mengunggah gambar tersebut.",
  },
  {
    id: "delivery",
    title: "Kapan produk digital dikirim setelah bayar?",
    body: "Setelah pembayaran selesai, klik tombol hijau \"Konfirmasi Pembayaran via WhatsApp\". Anda akan diarahkan ke chat admin dengan detail pesanan terisi otomatis. Admin memverifikasi mutasi lalu mengirim akses produk langsung ke WhatsApp Anda.",
  },
];

export function PaymentHelpAccordion() {
  const [openId, setOpenId] = useState<string | null>("scan");
  const reduceMotion = useReducedMotion();

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
      <h2 className="text-sm font-bold text-zinc-900">Bantuan Pembayaran QRIS</h2>
      <div className="mt-3 divide-y divide-zinc-100">
        {HELP_ITEMS.map((item) => {
          const isOpen = openId === item.id;
          return (
            <div key={item.id} className="py-2.5 first:pt-0 last:pb-0">
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? null : item.id)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-3 py-1 text-left text-xs font-semibold text-zinc-800 hover:text-teal-700"
              >
                <span>{item.title}</span>
                <CaretDown
                  className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 ${
                    isOpen ? "rotate-180 text-teal-700" : ""
                  }`}
                />
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={reduceMotion ? false : { opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <p className="pb-2 pt-1 text-xs leading-relaxed text-zinc-600">
                      {item.body}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
}
