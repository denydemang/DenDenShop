"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { WarningCircle } from "@phosphor-icons/react";
import { formatRupiah } from "@/lib/format";
import {
  CopyableValue,
  OrderSummaryCard,
  PaymentActions,
  type PaymentOrderData,
  PaymentStatusHeader,
  QrisCodeDisplay,
} from "./PaymentParts";

export function QrisPaymentClient({ invoiceCode }: { invoiceCode: string }) {
  const [data, setData] = useState<PaymentOrderData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [remainingMs, setRemainingMs] = useState<number>(0);

  const fetchOrder = useCallback(async () => {
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(invoiceCode)}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) return setError(json.error || "Pesanan tidak ditemukan.");
      setError(null);
      setData(json);
      setRemainingMs(new Date(json.order.expiresAt).getTime() - Date.now());
    } catch {
      setError("Gagal memuat detail pembayaran.");
    } finally {
      setLoading(false);
    }
  }, [invoiceCode]);

  useEffect(() => {
    let active = true;
    fetch(`/api/orders/${encodeURIComponent(invoiceCode)}`, { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json();
        if (!active) return;
        if (!res.ok) return setError(json.error || "Pesanan tidak ditemukan.");
        setData(json);
        setRemainingMs(new Date(json.order.expiresAt).getTime() - Date.now());
      })
      .catch(() => active && setError("Gagal memuat detail pembayaran."))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [invoiceCode]);

  useEffect(() => {
    if (!data || data.order.status !== "PENDING") return;
    const timer = window.setInterval(() => {
      const ms = new Date(data.order.expiresAt).getTime() - Date.now();
      setRemainingMs(ms);
      if (ms <= 0) {
        window.clearInterval(timer);
        void fetchOrder();
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [data, fetchOrder]);

  function handleDownloadQr() {
    if (!data) return;
    const link = document.createElement("a");
    link.href = data.qris.dataUrl;
    link.download = `QRIS-${data.order.invoiceCode}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  async function handleConfirmPayment() {
    if (!data) return;
    setConfirming(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(data.order.invoiceCode)}/confirm`,
        { method: "POST" }
      );
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal memproses konfirmasi.");
        void fetchOrder();
        return;
      }
      setData((prev) =>
        prev
          ? {
              ...prev,
              order: { ...prev.order, status: json.status, confirmedAt: json.confirmedAt },
              waUrl: json.waUrl,
            }
          : prev
      );
      if (json.waUrl) window.open(json.waUrl, "_blank", "noopener,noreferrer");
    } catch {
      setError("Gagal menghubungi server. Silakan coba lagi.");
    } finally {
      setConfirming(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-zinc-200 bg-white p-12 text-center text-sm text-zinc-500">
        Menyiapkan kode QRIS pembayaran...
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-zinc-200 bg-white p-8 text-center">
        <WarningCircle className="mx-auto h-10 w-10 text-rose-500" />
        <h1 className="mt-3 text-lg font-bold text-zinc-900">Tidak dapat memuat pesanan</h1>
        <p className="mt-1 text-sm text-zinc-500">{error}</p>
        <Link href="/" className="mt-5 inline-flex rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800">
          Kembali ke Toko
        </Link>
      </div>
    );
  }

  if (!data) return null;

  const { order, qris, waUrl, store } = data;
  const isClosed = order.status === "CANCELLED" || order.status === "EXPIRED";

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-sm">
        <PaymentStatusHeader status={order.status} remainingMs={remainingMs} />
        <div className="p-6">
          <div className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-zinc-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
            <CopyableValue
              label="Kode Invoice"
              displayValue={order.invoiceCode}
              rawValue={order.invoiceCode}
              valueClassName="font-mono text-sm font-bold text-zinc-900"
            />
            <CopyableValue
              label="Total Bayar (Nominal Pas)"
              displayValue={formatRupiah(order.totalAmount)}
              rawValue={String(order.totalAmount)}
              alignRight
              valueClassName="font-mono text-xl font-extrabold text-teal-800 tabular-nums"
            />
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
              <WarningCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!isClosed && order.status !== "PAID" && (
            <QrisCodeDisplay
              invoiceCode={order.invoiceCode}
              totalAmount={order.totalAmount}
              qris={qris}
              onDownload={handleDownloadQr}
            />
          )}

          <PaymentActions
            status={order.status}
            confirming={confirming}
            waUrl={waUrl}
            adminWhatsapp={store.adminWhatsapp}
            onConfirm={() => void handleConfirmPayment()}
            onRefresh={() => void fetchOrder()}
          />
        </div>
      </div>

      <OrderSummaryCard order={order} />
    </div>
  );
}
