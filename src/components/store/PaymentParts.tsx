"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowClockwise,
  ArrowSquareOut,
  Check,
  Clock,
  Copy,
  DownloadSimple,
  WhatsappLogo,
} from "@phosphor-icons/react";
import { formatDateTimeId, formatRupiah, getOrderStatusMeta } from "@/lib/format";

export interface PaymentOrderData {
  order: {
    invoiceCode: string;
    customerName: string;
    customerPhone: string;
    customerEmail: string | null;
    customerNote: string | null;
    subtotal: number;
    totalAmount: number;
    status: string;
    expiresAt: string;
    confirmedAt: string | null;
    paidAt: string | null;
    createdAt: string;
    items: {
      id: string;
      productTitle: string;
      unitPrice: number;
      qty: number;
      lineTotal: number;
    }[];
  };
  qris: {
    dataUrl: string;
    merchantName: string;
    merchantCity: string;
  };
  store: {
    storeName: string;
    adminWhatsapp: string;
  };
  waUrl: string | null;
}

export function formatCountdown(ms: number): string {
  if (ms <= 0) return "00:00";
  const totalSec = Math.floor(ms / 1000);
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hours > 0 ? `${pad(hours)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export function PaymentStatusHeader({
  status,
  remainingMs,
}: {
  status: string;
  remainingMs: number;
}) {
  const statusMeta = getOrderStatusMeta(status);
  return (
    <div className="border-b border-zinc-100 bg-zinc-50/70 px-6 py-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${statusMeta.className}`}>
          {statusMeta.label}
        </span>
        {status === "PENDING" && (
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-amber-800 tabular-nums">
            <Clock className="h-3.5 w-3.5" weight="bold" />
            Batas: {formatCountdown(remainingMs)}
          </span>
        )}
      </div>
      {statusMeta.description && (
        <p className="mt-2 text-xs text-zinc-600">{statusMeta.description}</p>
      )}
    </div>
  );
}

export function CopyableValue({
  label,
  displayValue,
  rawValue,
  alignRight,
  valueClassName,
}: {
  label: string;
  displayValue: string;
  rawValue: string;
  alignRight?: boolean;
  valueClassName: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(rawValue);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard blocked in non-HTTPS context
    }
  }

  return (
    <div className={alignRight ? "sm:text-right" : undefined}>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
        {label}
      </p>
      <div className={`mt-0.5 flex items-center gap-2 ${alignRight ? "sm:justify-end" : ""}`}>
        <span className={valueClassName}>{displayValue}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="rounded-md p-1 text-zinc-500 hover:bg-zinc-200 hover:text-zinc-900"
          aria-label={`Salin ${label}`}
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-emerald-600" weight="bold" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
        </button>
      </div>
    </div>
  );
}

export function QrisCodeDisplay({
  invoiceCode,
  totalAmount,
  qris,
  onDownload,
}: {
  invoiceCode: string;
  totalAmount: number;
  qris: PaymentOrderData["qris"];
  onDownload: () => void;
}) {
  return (
    <div className="mt-6 flex flex-col items-center">
      <div className="rounded-2xl border-2 border-zinc-900/10 bg-white p-4 shadow-xs">
        <p className="mb-2 text-center text-xs font-extrabold tracking-widest text-zinc-900">
          QRIS
        </p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={qris.dataUrl}
          alt={`QRIS Pembayaran ${invoiceCode}`}
          className="h-64 w-64 rounded-lg sm:h-72 sm:w-72"
        />
        <div className="mt-2 text-center">
          <p className="text-xs font-bold uppercase text-zinc-900">{qris.merchantName}</p>
          {qris.merchantCity && qris.merchantCity !== "-" && (
            <p className="text-[11px] uppercase text-zinc-500">{qris.merchantCity}</p>
          )}
        </div>
      </div>

      <p className="mt-3 max-w-sm text-center text-xs text-zinc-500">
        Scan dengan GoPay, DANA, OVO, ShopeePay, LinkAja, atau Mobile Banking. Nominal{" "}
        <strong className="font-mono text-zinc-800">{formatRupiah(totalAmount)}</strong>{" "}
        akan terisi otomatis.
      </p>

      <button
        type="button"
        onClick={onDownload}
        className="mt-3 inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-800 transition-colors hover:border-zinc-300 hover:bg-zinc-50"
      >
        <DownloadSimple className="h-3.5 w-3.5" weight="bold" />
        Download Gambar QRIS
      </button>
    </div>
  );
}

export function PaymentActions({
  status,
  confirming,
  waUrl,
  adminWhatsapp,
  onConfirm,
  onRefresh,
}: {
  status: string;
  confirming: boolean;
  waUrl: string | null;
  adminWhatsapp: string;
  onConfirm: () => void;
  onRefresh: () => void;
}) {
  const canPay = status === "PENDING";
  const isWaiting = status === "WAITING_CONFIRMATION";
  const isClosed = status === "CANCELLED" || status === "EXPIRED";

  return (
    <div className="mt-6 space-y-3">
      {(canPay || isWaiting) && (
        <button
          type="button"
          onClick={onConfirm}
          disabled={confirming}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-3.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-green-700 disabled:opacity-60"
        >
          <WhatsappLogo className="h-5 w-5" weight="fill" />
          <span>
            {confirming
              ? "Mengarahkan ke WhatsApp..."
              : isWaiting
              ? "Kirim Ulang Konfirmasi ke WhatsApp"
              : "Konfirmasi Pembayaran via WhatsApp"}
          </span>
        </button>
      )}

      {waUrl && (isWaiting || status === "PAID") && (
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 text-xs font-semibold text-green-800 hover:bg-green-100"
        >
          <span>Buka Chat WhatsApp Admin ({adminWhatsapp})</span>
          <ArrowSquareOut className="h-3.5 w-3.5" />
        </a>
      )}

      {isClosed && (
        <Link
          href="/"
          className="flex w-full items-center justify-center rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-800"
        >
          Buat Pesanan Baru
        </Link>
      )}

      <button
        type="button"
        onClick={onRefresh}
        className="flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800"
      >
        <ArrowClockwise className="h-3.5 w-3.5" />
        Muat Ulang Status Pesanan
      </button>
    </div>
  );
}

export function OrderSummaryCard({ order }: { order: PaymentOrderData["order"] }) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs">
      <h2 className="text-sm font-bold text-zinc-900">Detail Pesanan</h2>
      <dl className="mt-3 space-y-1.5 text-xs text-zinc-600">
        <div className="flex justify-between gap-4">
          <dt>Nama Pembeli</dt>
          <dd className="font-semibold text-zinc-900">{order.customerName}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt>WhatsApp</dt>
          <dd className="font-mono text-zinc-900">{order.customerPhone}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt>Dibuat</dt>
          <dd className="text-zinc-900">{formatDateTimeId(order.createdAt)}</dd>
        </div>
        {order.confirmedAt && (
          <div className="flex justify-between gap-4">
            <dt>Konfirmasi Dikirim</dt>
            <dd className="text-zinc-900">{formatDateTimeId(order.confirmedAt)}</dd>
          </div>
        )}
        {order.customerNote && (
          <div className="flex justify-between gap-4">
            <dt>Catatan</dt>
            <dd className="text-right text-zinc-900">{order.customerNote}</dd>
          </div>
        )}
      </dl>

      <ul className="mt-4 divide-y divide-zinc-100 border-t border-zinc-100 pt-3">
        {order.items.map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-3 py-2 text-sm">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-zinc-900">{item.productTitle}</p>
              <p className="font-mono text-xs text-zinc-500 tabular-nums">
                {item.qty} x {formatRupiah(item.unitPrice)}
              </p>
            </div>
            <span className="font-mono text-sm font-semibold text-zinc-900 tabular-nums">
              {formatRupiah(item.lineTotal)}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-3 flex items-baseline justify-between border-t border-zinc-200 pt-3">
        <span className="text-sm font-bold text-zinc-900">Total</span>
        <span className="font-mono text-base font-extrabold text-zinc-900 tabular-nums">
          {formatRupiah(order.totalAmount)}
        </span>
      </div>
    </div>
  );
}
