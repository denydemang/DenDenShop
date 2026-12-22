import { DEFAULT_WA_TEMPLATE } from "./constants";
import { prisma } from "./db";

export async function getStoreSettings() {
  const existing = await prisma.storeSetting.findUnique({
    where: { id: "default" },
  });

  if (existing) return existing;

  return prisma.storeSetting.create({
    data: {
      id: "default",
      storeName: process.env.STORE_NAME || "DenDenShop",
      tagline: "Produk digital pilihan, checkout cepat dengan QRIS nominal pas.",
      adminWhatsapp: (process.env.ADMIN_WHATSAPP || "6281234567890").replace(/\D/g, ""),
      qrisStaticString: "",
      orderExpiryMinutes: 60,
      waMessageTemplate: DEFAULT_WA_TEMPLATE,
      announcementText: "",
    },
  });
}

export async function getPublicStoreSettings() {
  const s = await getStoreSettings();
  return {
    storeName: s.storeName,
    tagline: s.tagline,
    adminWhatsapp: s.adminWhatsapp,
    orderExpiryMinutes: s.orderExpiryMinutes,
    announcementText: s.announcementText,
    qrisConfigured: s.qrisStaticString.trim().length > 0,
  };
}
