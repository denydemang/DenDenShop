import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { expireSingleOrderIfNeeded } from "@/lib/orders";
import { inspectQris, renderQrisDataUrl } from "@/lib/qris";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import {
  getClientIp,
  isValidInvoiceCode,
  maskEmail,
  maskPhone,
} from "@/lib/security";
import { getStoreSettings } from "@/lib/settings";
import { buildOrderWhatsappMessage, buildWhatsappUrl } from "@/lib/whatsapp";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ invoiceCode: string }> }
) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`order:view:${ip}`, 30, 60 * 1000);
  if (!limit.allowed) {
    return rateLimitResponse(limit.retryAfterSeconds);
  }

  const { invoiceCode } = await context.params;
  const normalizedCode = invoiceCode.trim().toUpperCase();
  if (!isValidInvoiceCode(normalizedCode)) {
    return NextResponse.json({ error: "Kode invoice tidak valid." }, { status: 400 });
  }

  let order = await prisma.order.findUnique({
    where: { invoiceCode: normalizedCode },
    include: { items: true },
  });

  if (!order) {
    return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
  }

  const didExpire = await expireSingleOrderIfNeeded(order.id);
  if (didExpire) {
    order = await prisma.order.findUniqueOrThrow({
      where: { id: order.id },
      include: { items: true },
    });
  }

  const [settings, qrDataUrl] = await Promise.all([
    getStoreSettings(),
    renderQrisDataUrl(order.qrisPayload),
  ]);

  let merchantName = settings.storeName;
  let merchantCity = "";
  try {
    const info = inspectQris(order.qrisPayload);
    merchantName = info.merchantName;
    merchantCity = info.merchantCity;
  } catch {
    // Keep store name fallback
  }

  const waUrl = order.confirmedAt
    ? buildWhatsappUrl(
        settings.adminWhatsapp,
        buildOrderWhatsappMessage({
          storeName: settings.storeName,
          adminWhatsapp: settings.adminWhatsapp,
          template: settings.waMessageTemplate,
          invoiceCode: order.invoiceCode,
          customerName: order.customerName,
          customerPhone: order.customerPhone,
          customerEmail: order.customerEmail,
          customerNote: order.customerNote,
          items: order.items,
          totalAmount: order.totalAmount,
          confirmedAt: order.confirmedAt,
        })
      )
    : null;

  return NextResponse.json(
    {
      order: {
        invoiceCode: order.invoiceCode,
        customerName: order.customerName,
        customerPhone: maskPhone(order.customerPhone),
        customerEmail: maskEmail(order.customerEmail),
        customerNote: order.customerNote,
        subtotal: order.subtotal,
        totalAmount: order.totalAmount,
        status: order.status,
        expiresAt: order.expiresAt,
        confirmedAt: order.confirmedAt,
        paidAt: order.paidAt,
        createdAt: order.createdAt,
        items: order.items.map((item) => ({
          id: item.id,
          productTitle: item.productTitle,
          unitPrice: item.unitPrice,
          qty: item.qty,
          lineTotal: item.lineTotal,
        })),
      },
      qris: {
        dataUrl: qrDataUrl,
        merchantName,
        merchantCity,
      },
      store: {
        storeName: settings.storeName,
        adminWhatsapp: settings.adminWhatsapp,
      },
      waUrl,
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
