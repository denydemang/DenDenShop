import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { inspectQris, normalizeQrisInput } from "@/lib/qris";
import { getStoreSettings } from "@/lib/settings";
import { storeSettingsSchema } from "@/lib/validators";
import { normalizeWhatsappNumber } from "@/lib/whatsapp";

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const settings = await getStoreSettings();
  let qrisInfo = null;
  if (settings.qrisStaticString.trim()) {
    try {
      qrisInfo = inspectQris(settings.qrisStaticString);
    } catch {
      qrisInfo = null;
    }
  }

  return NextResponse.json({ settings, qrisInfo });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Format JSON tidak valid." }, { status: 400 });
  }

  const parsed = storeSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Pengaturan tidak valid." },
      { status: 400 }
    );
  }

  const normalizedQris = normalizeQrisInput(parsed.data.qrisStaticString);
  let qrisInfo = null;
  if (normalizedQris) {
    try {
      qrisInfo = inspectQris(normalizedQris);
      if (!qrisInfo.valid) {
        return NextResponse.json(
          {
            error: `Checksum CRC QRIS tidak valid (terbaca ${qrisInfo.crcProvided}, seharusnya ${qrisInfo.crcCalculated}). Pastikan seluruh teks QRIS disalin utuh.`,
          },
          { status: 400 }
        );
      }
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Format QRIS statis tidak valid." },
        { status: 400 }
      );
    }
  }

  const settings = await prisma.storeSetting.upsert({
    where: { id: "default" },
    update: {
      storeName: parsed.data.storeName,
      tagline: parsed.data.tagline,
      adminWhatsapp: normalizeWhatsappNumber(parsed.data.adminWhatsapp),
      qrisStaticString: normalizedQris,
      orderExpiryMinutes: parsed.data.orderExpiryMinutes,
      waMessageTemplate: parsed.data.waMessageTemplate,
      announcementText: parsed.data.announcementText,
    },
    create: {
      id: "default",
      storeName: parsed.data.storeName,
      tagline: parsed.data.tagline,
      adminWhatsapp: normalizeWhatsappNumber(parsed.data.adminWhatsapp),
      qrisStaticString: normalizedQris,
      orderExpiryMinutes: parsed.data.orderExpiryMinutes,
      waMessageTemplate: parsed.data.waMessageTemplate,
      announcementText: parsed.data.announcementText,
    },
  });

  return NextResponse.json({ settings, qrisInfo });
}
