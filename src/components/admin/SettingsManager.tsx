"use client";

import { FormEvent, useState } from "react";
import { CheckCircle, FloppyDisk, QrCode, WarningCircle } from "@phosphor-icons/react";
import { formatRupiah } from "@/lib/format";

interface SettingsData {
  storeName: string;
  tagline: string;
  adminWhatsapp: string;
  qrisStaticString: string;
  orderExpiryMinutes: number;
  waMessageTemplate: string;
  announcementText: string;
}

interface QrisPreviewResult {
  info: {
    valid: boolean;
    isDynamic: boolean;
    merchantName: string;
    merchantCity: string;
    crcProvided: string;
  };
  amount: number;
  dataUrl: string;
}

export function SettingsManager({
  initialSettings,
}: {
  initialSettings: SettingsData;
}) {
  const [form, setForm] = useState<SettingsData>(initialSettings);
  const [testAmount, setTestAmount] = useState("1000");
  const [preview, setPreview] = useState<QrisPreviewResult | null>(null);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleTestQris() {
    setTesting(true);
    setError(null);
    setMessage(null);
    setPreview(null);

    try {
      const res = await fetch("/api/admin/qris-preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          qrisStaticString: form.qrisStaticString,
          amount: Number(testAmount) || 1000,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "String QRIS statis tidak valid.");
        return;
      }
      setPreview(json);
    } catch {
      setError("Gagal menguji string QRIS.");
    } finally {
      setTesting(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          orderExpiryMinutes: Number(form.orderExpiryMinutes),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal menyimpan pengaturan.");
        return;
      }
      setForm(json.settings);
      setMessage("Pengaturan toko & QRIS berhasil disimpan.");
    } catch {
      setError("Gagal menghubungi server.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900">
          Pengaturan Toko &amp; QRIS Dinamis
        </h1>
        <p className="text-sm text-zinc-500">
          Atur string QRIS statis merchant Anda, nomor WhatsApp admin, dan template pesan konfirmasi.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <WarningCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {message && (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle className="mt-0.5 h-4 w-4 shrink-0" weight="fill" />
          <span>{message}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-zinc-900">Identitas Toko &amp; WhatsApp</h2>

            <div>
              <label htmlFor="storeName" className="mb-1 block text-xs font-semibold text-zinc-700">
                Nama Toko *
              </label>
              <input
                id="storeName"
                type="text"
                required
                value={form.storeName}
                onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="storeTagline" className="mb-1 block text-xs font-semibold text-zinc-700">
                Tagline
              </label>
              <input
                id="storeTagline"
                type="text"
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="announcementText" className="mb-1 block text-xs font-semibold text-zinc-700">
                Banner Pengumuman Atas (opsional)
              </label>
              <input
                id="announcementText"
                type="text"
                value={form.announcementText}
                onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
                className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="adminWhatsapp" className="mb-1 block text-xs font-semibold text-zinc-700">
                  Nomor WhatsApp Admin *
                </label>
                <input
                  id="adminWhatsapp"
                  type="text"
                  required
                  value={form.adminWhatsapp}
                  onChange={(e) => setForm({ ...form, adminWhatsapp: e.target.value })}
                  placeholder="6281234567890"
                  className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 font-mono text-sm focus:border-teal-600 focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-zinc-500">
                  Format otomatis dikonversi ke awalan 62 saat redirect wa.me.
                </p>
              </div>
              <div>
                <label htmlFor="orderExpiryMinutes" className="mb-1 block text-xs font-semibold text-zinc-700">
                  Batas Waktu Bayar (menit)
                </label>
                <input
                  id="orderExpiryMinutes"
                  type="number"
                  min={5}
                  max={1440}
                  value={form.orderExpiryMinutes}
                  onChange={(e) =>
                    setForm({ ...form, orderExpiryMinutes: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 font-mono text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs">
            <label htmlFor="waMessageTemplate" className="block text-base font-bold text-zinc-900">
              Template Pesan Konfirmasi WA
            </label>
            <textarea
              id="waMessageTemplate"
              rows={9}
              required
              value={form.waMessageTemplate}
              onChange={(e) => setForm({ ...form, waMessageTemplate: e.target.value })}
              className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 font-mono text-xs leading-relaxed focus:border-teal-600 focus:outline-none"
            />
            <p className="text-[11px] leading-relaxed text-zinc-500">
              Variabel tersedia:{" "}
              <code className="rounded bg-zinc-100 px-1 py-0.5">{`{storeName}`}</code>{" "}
              <code className="rounded bg-zinc-100 px-1 py-0.5">{`{invoiceCode}`}</code>{" "}
              <code className="rounded bg-zinc-100 px-1 py-0.5">{`{customerName}`}</code>{" "}
              <code className="rounded bg-zinc-100 px-1 py-0.5">{`{customerPhone}`}</code>{" "}
              <code className="rounded bg-zinc-100 px-1 py-0.5">{`{customerEmail}`}</code>{" "}
              <code className="rounded bg-zinc-100 px-1 py-0.5">{`{itemsList}`}</code>{" "}
              <code className="rounded bg-zinc-100 px-1 py-0.5">{`{totalAmount}`}</code>{" "}
              <code className="rounded bg-zinc-100 px-1 py-0.5">{`{confirmedAt}`}</code>
            </p>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <div className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs">
            <label htmlFor="qrisStaticString" className="block text-base font-bold text-zinc-900">
              String QRIS Statis Merchant
            </label>
            <p className="text-xs leading-relaxed text-zinc-500">
              Scan/decode gambar QRIS statis toko Anda (diawali <code className="font-mono">000201...</code>) lalu tempel teksnya di sini. Sistem otomatis mengubahnya menjadi QRIS dinamis sesuai nominal pesanan.
            </p>

            <textarea
              id="qrisStaticString"
              rows={5}
              value={form.qrisStaticString}
              onChange={(e) => setForm({ ...form, qrisStaticString: e.target.value })}
              placeholder="00020101021126..."
              className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 font-mono text-xs break-all focus:border-teal-600 focus:outline-none"
            />

            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label htmlFor="testAmount" className="mb-1 block text-xs font-semibold text-zinc-700">
                  Nominal Uji (Rp)
                </label>
                <input
                  id="testAmount"
                  type="number"
                  min={1}
                  value={testAmount}
                  onChange={(e) => setTestAmount(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 px-3 py-2 font-mono text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>
              <button
                type="button"
                disabled={testing || !form.qrisStaticString.trim()}
                onClick={handleTestQris}
                className="inline-flex items-center gap-1.5 rounded-xl border border-teal-700 bg-teal-50 px-4 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-100 disabled:opacity-50"
              >
                <QrCode className="h-4 w-4" weight="bold" />
                {testing ? "Menguji..." : "Uji QRIS"}
              </button>
            </div>

            {preview && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 text-center">
                <p className="text-xs font-bold text-emerald-800">
                  QRIS Valid | CRC {preview.info.crcProvided}
                </p>
                <p className="mt-0.5 text-xs text-zinc-700">
                  {preview.info.merchantName} ({preview.info.merchantCity})
                </p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={preview.dataUrl}
                  alt="Preview QRIS Dinamis"
                  className="mx-auto mt-3 h-48 w-48 rounded-lg border border-zinc-200 bg-white p-2"
                />
                <p className="mt-2 font-mono text-xs font-semibold text-zinc-800">
                  Nominal Uji: {formatRupiah(preview.amount)}
                </p>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3.5 text-sm font-semibold text-white shadow-xs hover:bg-teal-800 disabled:opacity-60"
          >
            <FloppyDisk className="h-4 w-4" weight="bold" />
            <span>{saving ? "Menyimpan..." : "Simpan Semua Pengaturan"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
