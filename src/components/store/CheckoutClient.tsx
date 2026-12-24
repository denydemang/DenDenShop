"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Minus,
  Plus,
  QrCode,
  ShoppingBag,
  Trash,
  WarningCircle,
} from "@phosphor-icons/react";
import { formatRupiah } from "@/lib/format";
import { useCart } from "./CartProvider";

export function CheckoutClient({
  qrisConfigured,
}: {
  qrisConfigured: boolean;
}) {
  const router = useRouter();
  const { items, hydrated, subtotal, updateQty, removeItem, clearCart } = useCart();

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerNote, setCustomerNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!hydrated) {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center text-sm text-zinc-500">
        Memuat keranjang...
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-zinc-200 bg-white p-10 text-center shadow-xs">
        <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-400">
          <ShoppingBag className="h-7 w-7" />
        </span>
        <h1 className="text-xl font-bold text-zinc-900">Keranjang Anda kosong</h1>
        <p className="mt-2 text-sm text-zinc-500">
          Tambahkan produk digital ke keranjang terlebih dahulu untuk melanjutkan ke pembayaran QRIS.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Katalog
        </Link>
      </div>
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          customerNote,
          items: items.map((item) => ({
            productId: item.productId,
            qty: item.qty,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal membuat pesanan.");
        setSubmitting(false);
        return;
      }

      clearCart();
      router.push(`/bayar/${encodeURIComponent(data.invoiceCode)}`);
    } catch {
      setError("Koneksi terputus. Silakan coba lagi.");
      setSubmitting(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-7">
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs">
          <h1 className="text-xl font-bold text-zinc-900">Data Pembeli</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Detail ini digunakan untuk konfirmasi pesanan dan pengiriman produk via WhatsApp.
          </p>

          {!qrisConfigured && (
            <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900">
              <WarningCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <p className="font-semibold">QRIS toko belum diatur</p>
                <p className="mt-0.5 text-xs text-amber-800">
                  Admin perlu memasukkan string QRIS statis di menu Admin / Pengaturan sebelum checkout dapat memproses QRIS.
                </p>
              </div>
            </div>
          )}

          {error && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              <WarningCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form id="checkout-form" onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="customerName" className="mb-1.5 block text-sm font-semibold text-zinc-800">
                Nama Lengkap <span className="text-rose-600">*</span>
              </label>
              <input
                id="customerName"
                type="text"
                required
                minLength={2}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Contoh: Budi Santoso"
                className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm text-zinc-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
              />
            </div>

            <div>
              <label htmlFor="customerPhone" className="mb-1.5 block text-sm font-semibold text-zinc-800">
                Nomor WhatsApp <span className="text-rose-600">*</span>
              </label>
              <input
                id="customerPhone"
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Contoh: 081234567890"
                className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm text-zinc-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
              />
              <p className="mt-1 text-xs text-zinc-500">
                Produk digital atau akses akun akan dikirim ke nomor ini.
              </p>
            </div>

            <div>
              <label htmlFor="customerEmail" className="mb-1.5 block text-sm font-semibold text-zinc-800">
                Email <span className="text-rose-600">*</span>
              </label>
              <input
                id="customerEmail"
                type="email"
                required
                maxLength={191}
                autoComplete="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="budi@contoh.com"
                className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm text-zinc-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
              />
              <p className="mt-1 text-xs text-zinc-500">
                Digunakan untuk pengiriman produk digital atau konfirmasi pesanan.
              </p>
            </div>

            <div>
              <label htmlFor="customerNote" className="mb-1.5 block text-sm font-semibold text-zinc-800">
                Catatan untuk Admin <span className="text-xs font-normal text-zinc-400">(opsional)</span>
              </label>
              <textarea
                id="customerNote"
                rows={3}
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
                placeholder="Misal: email untuk undangan Canva atau permintaan khusus..."
                className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm text-zinc-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
              />
            </div>
          </form>
        </div>
      </div>

      <div className="lg:col-span-5">
        <div className="sticky top-24 rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-zinc-900">Ringkasan Pesanan</h2>
          <ul className="mt-4 divide-y divide-zinc-100">
            {items.map((item) => {
              const maxReached = item.stock !== null && item.qty >= item.stock;
              return (
                <li key={item.productId} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm font-semibold text-zinc-900">
                        {item.title}
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-zinc-500 tabular-nums">
                        {formatRupiah(item.price)} / item
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.productId)}
                      className="rounded-lg p-1 text-zinc-400 hover:bg-rose-50 hover:text-rose-600"
                      aria-label={`Hapus ${item.title}`}
                    >
                      <Trash className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between">
                    <div className="inline-flex items-center rounded-lg border border-zinc-200 bg-zinc-50">
                      <button
                        type="button"
                        onClick={() => updateQty(item.productId, item.qty - 1)}
                        aria-label={`Kurangi jumlah ${item.title}`}
                        className="flex h-7 w-7 items-center justify-center rounded-l-lg text-zinc-600 hover:bg-zinc-200/70"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-8 text-center font-mono text-xs font-semibold tabular-nums">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        disabled={maxReached}
                        onClick={() => updateQty(item.productId, item.qty + 1)}
                        aria-label={`Tambah jumlah ${item.title}`}
                        className="flex h-7 w-7 items-center justify-center rounded-r-lg text-zinc-600 hover:bg-zinc-200/70 disabled:opacity-40"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <span className="font-mono text-sm font-bold text-zinc-900 tabular-nums">
                      {formatRupiah(item.price * item.qty)}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="mt-5 space-y-2 border-t border-zinc-200 pt-4">
            <div className="flex items-center justify-between text-sm text-zinc-600">
              <span>Metode Pembayaran</span>
              <span className="font-semibold text-zinc-900">QRIS Dinamis</span>
            </div>
            <div className="flex items-center justify-between text-sm text-zinc-600">
              <span>Biaya Tambahan</span>
              <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                Rp 0 (Nominal Pas)
              </span>
            </div>
            <div className="flex items-baseline justify-between pt-2">
              <span className="text-base font-bold text-zinc-900">Total Bayar</span>
              <span className="font-mono text-xl font-extrabold text-teal-800 tabular-nums">
                {formatRupiah(subtotal)}
              </span>
            </div>
          </div>

          <button
            type="submit"
            form="checkout-form"
            disabled={submitting || !qrisConfigured}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-zinc-300"
          >
            <QrCode className="h-4 w-4" weight="bold" />
            <span>{submitting ? "Membuat QRIS..." : "Buat Pesanan & Generate QRIS"}</span>
          </button>

          <p className="mt-3 text-center text-xs text-zinc-500">
            Harga dihitung ulang otomatis di server. Setelah scan &amp; bayar, Anda akan diarahkan ke WhatsApp admin.
          </p>
        </div>
      </div>
    </div>
  );
}
