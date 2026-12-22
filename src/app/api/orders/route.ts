import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { generateInvoiceCode } from "@/lib/format";
import { expireStaleOrders } from "@/lib/orders";
import { generateDynamicQris } from "@/lib/qris";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { assertSameOrigin, getClientIp, readJsonWithLimit } from "@/lib/security";
import { getStoreSettings } from "@/lib/settings";
import { createOrderSchema } from "@/lib/validators";
import { normalizeWhatsappNumber } from "@/lib/whatsapp";

type OrderItemDraft = {
  productId: string;
  productTitle: string;
  unitPrice: number;
  qty: number;
  lineTotal: number;
  stockTracked: boolean;
};

function mergeItemQuantities(items: { productId: string; qty: number }[]) {
  const qtyByProductId = new Map<string, number>();
  for (const item of items) {
    qtyByProductId.set(
      item.productId,
      (qtyByProductId.get(item.productId) || 0) + item.qty
    );
  }
  return qtyByProductId;
}

async function reserveOrderItemsTx(
  tx: Prisma.TransactionClient,
  qtyByProductId: Map<string, number>
): Promise<{ orderItemsData: OrderItemDraft[]; subtotal: number }> {
  const productIds = Array.from(qtyByProductId.keys());
  const products = await tx.product.findMany({
    where: { id: { in: productIds }, isActive: true },
  });
  const productMap = new Map(products.map((p) => [p.id, p]));

  let subtotal = 0;
  const orderItemsData: OrderItemDraft[] = [];

  for (const [productId, qty] of qtyByProductId.entries()) {
    const product = productMap.get(productId);
    if (!product) throw new Error("PRODUCT_UNAVAILABLE");
    if (qty > 99) throw new Error(`MAX_QTY:${product.title}`);

    const stockTracked = product.stock !== null;
    if (stockTracked) {
      const decremented = await tx.product.updateMany({
        where: { id: product.id, isActive: true, stock: { gte: qty } },
        data: { stock: { decrement: qty } },
      });
      if (decremented.count === 0) throw new Error(`OUT_OF_STOCK:${product.title}`);
    }

    const lineTotal = product.price * qty;
    subtotal += lineTotal;
    orderItemsData.push({
      productId: product.id,
      productTitle: product.title,
      unitPrice: product.price,
      qty,
      lineTotal,
      stockTracked,
    });
  }

  if (subtotal <= 0) throw new Error("INVALID_TOTAL");
  return { orderItemsData, subtotal };
}

async function pickUniqueInvoiceCode(tx: Prisma.TransactionClient): Promise<string> {
  let invoiceCode = generateInvoiceCode();
  for (let attempt = 0; attempt < 5; attempt++) {
    const clash = await tx.order.findUnique({
      where: { invoiceCode },
      select: { id: true },
    });
    if (!clash) break;
    invoiceCode = generateInvoiceCode();
  }
  return invoiceCode;
}

function mapOrderError(err: unknown): NextResponse {
  const message = err instanceof Error ? err.message : "Terjadi kesalahan server.";
  if (message === "PRODUCT_UNAVAILABLE") {
    return NextResponse.json(
      { error: "Salah satu produk di keranjang sudah tidak tersedia." },
      { status: 400 }
    );
  }
  if (message.startsWith("OUT_OF_STOCK:")) {
    const title = message.slice("OUT_OF_STOCK:".length);
    return NextResponse.json(
      { error: `Stok "${title}" tidak mencukupi. Kurangi jumlah atau hapus dari keranjang.` },
      { status: 409 }
    );
  }
  if (message.startsWith("MAX_QTY:")) {
    const title = message.slice("MAX_QTY:".length);
    return NextResponse.json(
      { error: `Jumlah maksimal untuk "${title}" adalah 99 per transaksi.` },
      { status: 400 }
    );
  }
  return NextResponse.json({ error: message }, { status: 400 });
}

export async function POST(req: NextRequest) {
  const csrfError = assertSameOrigin(req);
  if (csrfError) return csrfError;

  const ip = getClientIp(req);
  const limit = checkRateLimit(`order:create:${ip}`, 10, 10 * 60 * 1000);
  if (!limit.allowed) {
    return rateLimitResponse(
      limit.retryAfterSeconds,
      "Terlalu banyak pesanan dibuat dalam waktu singkat. Silakan tunggu beberapa menit."
    );
  }

  const parsedBody = await readJsonWithLimit(req, 16_384);
  if (parsedBody.error) return parsedBody.error;

  const parsed = createOrderSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data pesanan tidak valid." },
      { status: 400 }
    );
  }

  await expireStaleOrders();
  const settings = await getStoreSettings();
  if (!settings.qrisStaticString.trim()) {
    return NextResponse.json(
      { error: "Toko belum mengatur QRIS pembayaran. Silakan hubungi admin terlebih dahulu." },
      { status: 503 }
    );
  }

  const { customerName, customerPhone, customerEmail, customerNote, items } = parsed.data;
  const qtyByProductId = mergeItemQuantities(items);

  try {
    const order = await prisma.$transaction(async (tx) => {
      const { orderItemsData, subtotal } = await reserveOrderItemsTx(tx, qtyByProductId);
      const qrisPayload = generateDynamicQris(settings.qrisStaticString, subtotal);
      const expiresAt = new Date(Date.now() + settings.orderExpiryMinutes * 60 * 1000);
      const invoiceCode = await pickUniqueInvoiceCode(tx);

      return tx.order.create({
        data: {
          invoiceCode,
          customerName,
          customerPhone: normalizeWhatsappNumber(customerPhone),
          customerEmail: customerEmail || null,
          customerNote: customerNote || null,
          subtotal,
          totalAmount: subtotal,
          qrisPayload,
          status: "PENDING",
          expiresAt,
          items: { create: orderItemsData },
        },
        include: { items: true },
      });
    });

    return NextResponse.json(
      { invoiceCode: order.invoiceCode, totalAmount: order.totalAmount, expiresAt: order.expiresAt },
      { status: 201 }
    );
  } catch (err) {
    return mapOrderError(err);
  }
}
