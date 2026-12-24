import type { OrderStatus } from "./constants";

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateTimeId(date: Date | string): string {
  const value = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(value) + " WIB";
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

export function generateInvoiceCode(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const stamp = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  for (let i = 0; i < bytes.length; i++) {
    suffix += chars[bytes[i] % chars.length];
  }
  return `DDS-${stamp}-${suffix}`;
}

export function getOrderStatusMeta(status: string): {
  label: string;
  className: string;
  description: string;
} {
  switch (status as OrderStatus) {
    case "PENDING":
      return {
        label: "Menunggu Pembayaran",
        className: "bg-amber-50 text-amber-800 border-amber-200",
        description: "Silakan scan QRIS dan lakukan pembayaran sebelum batas waktu.",
      };
    case "WAITING_CONFIRMATION":
      return {
        label: "Menunggu Konfirmasi Admin",
        className: "bg-sky-50 text-sky-800 border-sky-200",
        description: "Konfirmasi telah dikirim ke WhatsApp. Admin sedang memverifikasi dana masuk.",
      };
    case "PAID":
      return {
        label: "Lunas",
        className: "bg-emerald-50 text-emerald-800 border-emerald-200",
        description: "Pembayaran telah diverifikasi oleh admin.",
      };
    case "CANCELLED":
      return {
        label: "Dibatalkan",
        className: "bg-rose-50 text-rose-800 border-rose-200",
        description: "Pesanan telah dibatalkan dan stok dikembalikan.",
      };
    case "EXPIRED":
      return {
        label: "Kedaluwarsa",
        className: "bg-zinc-100 text-zinc-700 border-zinc-200",
        description: "Batas waktu pembayaran telah berakhir dan stok dikembalikan.",
      };
    default:
      return {
        label: status,
        className: "bg-zinc-100 text-zinc-700 border-zinc-200",
        description: "",
      };
  }
}

export function formatViewCount(count: number): string {
  const safe = Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
  if (safe < 1000) return String(safe);
  return new Intl.NumberFormat("id-ID", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(safe);
}

export function getStockMeta(stock: number | null): {
  label: string;
  available: boolean;
  tone: "unlimited" | "in_stock" | "low" | "out";
} {
  if (stock === null) {
    return { label: "Stok tersedia", available: true, tone: "unlimited" };
  }
  if (stock <= 0) {
    return { label: "Stok habis", available: false, tone: "out" };
  }
  if (stock <= 5) {
    return { label: `Sisa ${stock}`, available: true, tone: "low" };
  }
  return { label: `Stok ${stock}`, available: true, tone: "in_stock" };
}
