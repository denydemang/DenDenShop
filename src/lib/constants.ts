export const ORDER_STATUSES = [
  "PENDING",
  "WAITING_CONFIRMATION",
  "PAID",
  "CANCELLED",
  "EXPIRED",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const DEFAULT_WA_TEMPLATE = [
  "Halo Admin {storeName}, saya sudah melakukan pembayaran via QRIS.",
  "",
  "*Detail Pesanan*",
  "Invoice: {invoiceCode}",
  "Nama: {customerName}",
  "No. WA: {customerPhone}",
  "Email: {customerEmail}",
  "",
  "*Produk*",
  "{itemsList}",
  "",
  "Total Bayar: *{totalAmount}*",
  "Waktu Konfirmasi: {confirmedAt}",
  "",
  "Mohon dicek dan diproses ya, terima kasih!",
].join("\n");

export interface PublicCategory {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  sortOrder: number;
}

export interface PublicProduct {
  id: string;
  categoryId: string | null;
  category: { id: string; name: string; slug: string } | null;
  title: string;
  slug: string;
  description: string;
  price: number;
  imageUrl: string | null;
  galleryImages: string[];
  catalogVideos: string[];
  stock: number | null;
  isActive: boolean;
  isFeatured: boolean;
  deliveryInfo: string | null;
  viewCount: number;
}

export interface CartItem {
  productId: string;
  slug: string;
  title: string;
  price: number;
  qty: number;
  imageUrl: string | null;
  stock: number | null;
}
