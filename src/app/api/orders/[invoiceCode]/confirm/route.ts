import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { expireSingleOrderIfNeeded } from "@/lib/orders";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { assertSameOrigin, getClientIp, isValidInvoiceCode } from "@/lib/security";
import { getStoreSettings } from "@/lib/settings";
import { buildOrderWhatsappMessage, buildWhatsappUrl } from "@/lib/whatsapp";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ invoiceCode: string }> }
) {
  const csrfError = assertSameOrigin(req);
  if (csrfError) return csrfError;

  const ip = getClientIp(req);
  const limit = checkRateLimit(`order:confirm:${ip}`, 10, 5 * 60 * 1000);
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
    return NextResponse.json(
      { error: "Batas waktu pembayaran sudah habis. Silakan buat pesanan baru." },
      { status: 410 }
    );
  }

  if (order.status === "CANCELLED" || order.status === "EXPIRED") {
    return NextResponse.json(
      { error: "Pesanan ini sudah tidak aktif. Silakan buat pesanan baru." },
      { status: 400 }
    );
  }

  const confirmedAt = order.confirmedAt ?? new Date();
  if (order.status === "PENDING") {
    order = await prisma.order.update({
      where: { id: order.id },
      data: {
        status: "WAITING_CONFIRMATION",
        confirmedAt,
      },
      include: { items: true },
    });
  }

  const settings = await getStoreSettings();
  const message = buildOrderWhatsappMessage({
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
    confirmedAt: order.confirmedAt ?? confirmedAt,
  });

  const waUrl = buildWhatsappUrl(settings.adminWhatsapp, message);

  return NextResponse.json(
    {
      status: order.status,
      confirmedAt: order.confirmedAt,
      waUrl,
      message,
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
