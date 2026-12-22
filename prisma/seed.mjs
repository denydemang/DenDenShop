import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  DEFAULT_WA_TEMPLATE,
  SAMPLE_CATEGORIES,
  SAMPLE_PRODUCTS,
} from "./seed-data.mjs";
import { evaluateSeedPlan } from "./seed-guard.mjs";

const prisma = new PrismaClient();

function writeLog(message) {
  process.stdout.write(`[seed] ${message}\n`);
}

async function getDatabaseCounts() {
  const [adminCount, settingCount, categoryCount, productCount, orderCount] =
    await Promise.all([
      prisma.adminUser.count(),
      prisma.storeSetting.count(),
      prisma.category.count(),
      prisma.product.count(),
      prisma.order.count(),
    ]);
  return { adminCount, settingCount, categoryCount, productCount, orderCount };
}

async function ensureInitialAdmin() {
  const email = (process.env.ADMIN_EMAIL || "admin@dendenshop.local").trim().toLowerCase();
  const name = (process.env.ADMIN_NAME || "Admin DenDenShop").trim();
  const password = process.env.ADMIN_PASSWORD || "ChangeMe123!";
  const passwordHash = await bcrypt.hash(password, 10);

  await prisma.adminUser.create({ data: { email, name, passwordHash } });
  writeLog(`Akun admin awal dibuat: ${email}`);
}

async function ensureInitialSettings() {
  const storeName = (process.env.STORE_NAME || "DenDenShop").trim();
  const adminWhatsapp = (process.env.ADMIN_WHATSAPP || "6281234567890").replace(/\D/g, "");

  await prisma.storeSetting.create({
    data: {
      id: "default",
      storeName,
      tagline: "Produk digital pilihan, checkout cepat dengan QRIS nominal pas.",
      adminWhatsapp,
      qrisStaticString: "",
      orderExpiryMinutes: 60,
      waMessageTemplate: DEFAULT_WA_TEMPLATE,
      announcementText: "Pembayaran nominal pas via QRIS • Konfirmasi cepat lewat WhatsApp Admin",
    },
  });
  writeLog("Pengaturan toko awal dibuat.");
}

async function seedSampleCatalog() {
  const categoryMap = {};
  for (const cat of SAMPLE_CATEGORIES) {
    const record = await prisma.category.create({ data: cat });
    categoryMap[cat.slug] = record.id;
  }

  for (const item of SAMPLE_PRODUCTS) {
    const { categorySlug, galleryImages, catalogVideos, ...data } = item;
    await prisma.product.create({
      data: {
        ...data,
        galleryImages: JSON.stringify(galleryImages || []),
        catalogVideos: JSON.stringify(catalogVideos || []),
        categoryId: categoryMap[categorySlug] ?? null,
      },
    });
  }

  writeLog(
    `${SAMPLE_CATEGORIES.length} kategori dan ${SAMPLE_PRODUCTS.length} produk contoh dibuat.`
  );
}

async function backfillSampleTaglinesAndMedia() {
  let updatedCategories = 0;
  for (const cat of SAMPLE_CATEGORIES) {
    const existing = await prisma.category.findUnique({
      where: { slug: cat.slug },
      select: { id: true, tagline: true },
    });
    if (!existing || existing.tagline.trim().length > 0 || !cat.tagline) continue;
    await prisma.category.update({
      where: { id: existing.id },
      data: { tagline: cat.tagline },
    });
    updatedCategories += 1;
  }

  let updatedProducts = 0;
  for (const item of SAMPLE_PRODUCTS) {
    const existing = await prisma.product.findUnique({
      where: { slug: item.slug },
      select: { id: true, imageUrl: true, galleryImages: true, catalogVideos: true },
    });
    if (!existing) continue;

    const patch = {};
    if (!existing.imageUrl && item.imageUrl) {
      patch.imageUrl = item.imageUrl;
    }
    if (!existing.galleryImages || existing.galleryImages === "[]") {
      patch.galleryImages = JSON.stringify(item.galleryImages || []);
    }
    if (!existing.catalogVideos || existing.catalogVideos === "[]") {
      patch.catalogVideos = JSON.stringify(item.catalogVideos || []);
    }
    if (Object.keys(patch).length > 0) {
      await prisma.product.update({ where: { id: existing.id }, data: patch });
      updatedProducts += 1;
    }
  }

  writeLog(
    `Backfill eksplisit selesai (kategori=${updatedCategories}, produk=${updatedProducts}).`
  );
}

async function main() {
  const counts =
    process.env.SKIP_SEED === "true"
      ? { adminCount: 0, settingCount: 0, categoryCount: 0, productCount: 0, orderCount: 0 }
      : await getDatabaseCounts();

  const plan = evaluateSeedPlan(counts, process.env);
  if (plan.skipAll) {
    writeLog(`Seeder dilewati: ${plan.reason}.`);
    return;
  }

  if (plan.seedAdmin) await ensureInitialAdmin();
  if (plan.seedSettings) await ensureInitialSettings();
  if (plan.seedCatalog) await seedSampleCatalog();
  if (plan.runBackfill) await backfillSampleTaglinesAndMedia();
}

main()
  .catch((err) => {
    process.stderr.write(`[seed] Error: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
