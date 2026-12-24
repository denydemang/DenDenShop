import { DEFAULT_WA_TEMPLATE } from "./constants";
import { formatDateTimeId, formatRupiah } from "./format";

export function normalizeWhatsappNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) return "62" + digits.slice(1);
  if (digits.startsWith("62")) return digits;
  if (digits.startsWith("8")) return "62" + digits;
  return digits;
}

export function formatWhatsappDisplay(raw: string): string {
  const digits = normalizeWhatsappNumber(raw);
  if (!digits) return "-";
  if (digits.startsWith("62") && digits.length >= 10) {
    const rest = digits.slice(2);
    const p1 = rest.slice(0, 3);
    const p2 = rest.slice(3, 7);
    const p3 = rest.slice(7);
    return `+62 ${p1}-${p2}${p3 ? `-${p3}` : ""}`;
  }
  return `+${digits}`;
}

export interface OrderWaParams {
  storeName: string;
  adminWhatsapp: string;
  template?: string | null;
  invoiceCode: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  customerNote?: string | null;
  items: { productTitle: string; qty: number; lineTotal: number }[];
  totalAmount: number;
  confirmedAt: Date | string;
}

export function buildOrderWhatsappMessage(params: OrderWaParams): string {
  const template = params.template?.trim() ? params.template : DEFAULT_WA_TEMPLATE;
  const itemsList = params.items
    .map((item) => `- ${item.productTitle} x${item.qty} (${formatRupiah(item.lineTotal)})`)
    .join("\n");

  const replacements: Record<string, string> = {
    "{storeName}": params.storeName,
    "{invoiceCode}": params.invoiceCode,
    "{customerName}": params.customerName,
    "{customerPhone}": params.customerPhone,
    "{customerEmail}": params.customerEmail || "-",
    "{customerNote}": params.customerNote || "-",
    "{itemsList}": itemsList,
    "{totalAmount}": formatRupiah(params.totalAmount),
    "{confirmedAt}": formatDateTimeId(params.confirmedAt),
  };

  let message = template;
  for (const [token, value] of Object.entries(replacements)) {
    message = message.replaceAll(token, value);
  }

  const email = params.customerEmail?.trim();
  if (email && !template.includes("{customerEmail}")) {
    const phoneLine = `No. WA: ${params.customerPhone}`;
    if (message.includes(phoneLine)) {
      message = message.replace(phoneLine, `${phoneLine}\nEmail: ${email}`);
    } else {
      message += `\n\nEmail: ${email}`;
    }
  }

  if (params.customerNote?.trim() && !template.includes("{customerNote}")) {
    message += `\n\nCatatan: ${params.customerNote.trim()}`;
  }

  return message;
}

export interface ProductInquiryParams {
  storeName: string;
  adminWhatsapp: string;
  productTitle: string;
  price: number;
  stock?: number | null;
  productUrl?: string;
  topic?: string;
  customQuestion?: string;
}

export function buildProductInquiryMessage(params: ProductInquiryParams): string {
  const lines = [
    `Halo Admin ${params.storeName}, saya ingin bertanya tentang produk:`,
    "",
    `Produk: *${params.productTitle}*`,
    `Harga: ${formatRupiah(params.price)}`,
  ];

  if (params.stock === 0) {
    lines.push("Status di web: Stok habis (tanya restock)");
  } else if (typeof params.stock === "number" && params.stock > 0) {
    lines.push(`Stok di web: Tersisa ${params.stock}`);
  }

  if (params.productUrl?.trim()) {
    lines.push(`Link: ${params.productUrl.trim()}`);
  }

  if (params.topic?.trim()) {
    lines.push(`Topik: ${params.topic.trim()}`);
  }

  if (params.customQuestion?.trim()) {
    lines.push("", `Pertanyaan: ${params.customQuestion.trim()}`);
  } else {
    lines.push("", "Mohon informasinya ya, terima kasih!");
  }

  return lines.join("\n");
}

export function buildProductInquiryUrl(params: ProductInquiryParams): string {
  return buildWhatsappUrl(params.adminWhatsapp, buildProductInquiryMessage(params));
}

export function buildGeneralAdminMessage(storeName: string, topic?: string): string {
  if (topic?.trim()) {
    return `Halo Admin ${storeName}, saya ingin menanyakan mengenai: ${topic.trim()}. Mohon bantuannya ya, terima kasih!`;
  }
  return `Halo Admin ${storeName}, saya butuh bantuan terkait produk atau pemesanan di toko Anda. Terima kasih!`;
}

export function buildGameRequestMessage(storeName: string, requestedTitle?: string): string {
  const title = requestedTitle?.trim();
  const lines = [
    `Halo Admin ${storeName}, saya mau request game yang belum ada di katalog.`,
    "",
    title ? `Nama game: *${title}*` : "Nama game: ",
    "Info dari web: estimasi pengerjaan 3 hari.",
    "",
    "Mohon info ketersediaan dan harganya ya, terima kasih!",
  ];
  return lines.join("\n");
}

export function buildWhatsappUrl(phone: string, message: string): string {
  const normalized = normalizeWhatsappNumber(phone);
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
