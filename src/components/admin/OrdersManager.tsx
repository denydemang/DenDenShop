"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowSquareOut,
  MagnifyingGlass,
  WarningCircle,
  WhatsappLogo,
} from "@phosphor-icons/react";
import { ORDER_STATUSES } from "@/lib/constants";
import { formatDateTimeId, formatRupiah, getOrderStatusMeta } from "@/lib/format";

interface AdminOrderItem {
  id: string;
  productTitle: string;
  unitPrice: number;
  qty: number;
  lineTotal: number;
}

export interface AdminOrder {
  id: string;
  invoiceCode: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  customerNote: string | null;
  totalAmount: number;
  status: string;
  createdAt: string;
  confirmedAt: string | null;
  paidAt: string | null;
  items: AdminOrderItem[];
}

function OrderCard({
  order,
  updating,
  onStatusChange,
}: {
  order: AdminOrder;
  updating: boolean;
  onStatusChange: (order: AdminOrder, nextStatus: string) => void;
}) {
  const meta = getOrderStatusMeta(order.status);
  const buyerWaMsg = encodeURIComponent(
    `Halo ${order.customerName}, terkait pesanan ${order.invoiceCode} senilai ${formatRupiah(order.totalAmount)}:`
  );

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-bold text-zinc-900">
              {order.invoiceCode}
            </span>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.className}`}
            >
              {meta.label}
            </span>
            <span className="text-xs text-zinc-500">
              {formatDateTimeId(order.createdAt)}
            </span>
          </div>

          <div className="text-sm text-zinc-700">
            <span className="font-semibold text-zinc-900">{order.customerName}</span>{" "}
            <span className="text-zinc-400">|</span>{" "}
            <span className="font-mono text-xs">{order.customerPhone}</span>
            {order.customerEmail && (
              <span className="text-xs text-zinc-500"> | {order.customerEmail}</span>
            )}
          </div>

          <ul className="space-y-0.5 text-xs text-zinc-600">
            {order.items.map((item) => (
              <li key={item.id}>
                - {item.productTitle} x{item.qty} ({formatRupiah(item.lineTotal)})
              </li>
            ))}
          </ul>

          {order.customerNote && (
            <p className="rounded-lg bg-zinc-50 px-3 py-1.5 text-xs text-zinc-600">
              Catatan: {order.customerNote}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2.5 lg:w-64 lg:items-end">
          <p className="font-mono text-lg font-extrabold text-zinc-900 tabular-nums">
            {formatRupiah(order.totalAmount)}
          </p>

          <select
            aria-label={`Ubah status ${order.invoiceCode}`}
            value={order.status}
            disabled={updating}
            onChange={(e) => onStatusChange(order, e.target.value)}
            className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-800 focus:border-teal-600 focus:outline-none"
          >
            {ORDER_STATUSES.map((st) => (
              <option key={st} value={st}>
                {getOrderStatusMeta(st).label}
              </option>
            ))}
          </select>

          <div className="flex w-full gap-2">
            <a
              href={`https://wa.me/${order.customerPhone}?text=${buyerWaMsg}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-green-600 px-3 py-2 text-xs font-semibold text-white hover:bg-green-700"
            >
              <WhatsappLogo className="h-3.5 w-3.5" weight="fill" />
              Chat WA
            </a>
            <Link
              href={`/bayar/${encodeURIComponent(order.invoiceCode)}`}
              target="_blank"
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
            >
              Invoice
              <ArrowSquareOut className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function OrdersManager({ initialOrders }: { initialOrders: AdminOrder[] }) {
  const [orders, setOrders] = useState<AdminOrder[]>(initialOrders);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== "ALL" && order.status !== statusFilter) return false;
      if (!q) return true;
      return (
        order.invoiceCode.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.customerPhone.toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, search]);

  async function handleStatusChange(order: AdminOrder, nextStatus: string) {
    if (nextStatus === order.status) return;
    if (nextStatus === "CANCELLED") {
      const ok = window.confirm(
        `Batalkan pesanan ${order.invoiceCode}? Stok produk yang dibatasi akan dikembalikan otomatis.`
      );
      if (!ok) return;
    }

    setUpdatingId(order.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal memperbarui status pesanan.");
        return;
      }
      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? {
                ...o,
                status: json.order.status,
                paidAt: json.order.paidAt,
                confirmedAt: json.order.confirmedAt,
              }
            : o
        )
      );
    } catch {
      setError("Gagal menghubungi server.");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900">
          Pesanan
        </h1>
        <p className="text-sm text-zinc-500">
          Verifikasi mutasi QRIS masuk, ubah status ke Lunas, atau batalkan untuk mengembalikan stok.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter("ALL")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              statusFilter === "ALL"
                ? "bg-zinc-900 text-white"
                : "border border-zinc-200 bg-white text-zinc-700"
            }`}
          >
            Semua ({orders.length})
          </button>
          {ORDER_STATUSES.map((status) => {
            const meta = getOrderStatusMeta(status);
            const count = orders.filter((o) => o.status === status).length;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                  statusFilter === status
                    ? "bg-zinc-900 text-white"
                    : "border border-zinc-200 bg-white text-zinc-700"
                }`}
              >
                {meta.label} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <MagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            aria-label="Cari invoice atau nama pembeli"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari invoice / nama..."
            className="w-full rounded-xl border border-zinc-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-teal-600 focus:outline-none"
          />
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
          <WarningCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-zinc-200 bg-white px-6 py-12 text-center text-sm text-zinc-500">
            Tidak ada pesanan yang sesuai filter.
          </div>
        ) : (
          filtered.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              updating={updatingId === order.id}
              onStatusChange={handleStatusChange}
            />
          ))
        )}
      </div>
    </div>
  );
}
