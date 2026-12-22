import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  DEFAULT_WA_TEMPLATE,
  SAMPLE_CATEGORIES,
  SAMPLE_PRODUCTS,
} from "./seed-data.mjs";

const prisma = new PrismaClient();

function writeLog(message) {
  process.stdout.write(`[seed] ${message}\n`);
}

async function ensureAdminUser() {
  const email = (process.env.ADMIN_EMAIL || "admin@dendenshop.local").trim().toLowerCase();
  const name = (process.env.ADMIN_NAME || "Admin DenDenShop").trim();
  const password = process.env.ADMIN_PASSWORD || "ChangeMe123!";

  const existing = await prisma.adminUser.findUnique({ where: { email } });
  if (existing) {
    writeLog(`Akun admin sudah ada: ${email}`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.adminUser.create({ data: { email, name, passwordHash } });
  writeLog(`Akun admin dibuat: ${email}`);
}

async function ensureStoreSettings() {
  const storeName = (process.env.STORE_NAME || "DenDenShop").trim();
  const adminWhatsapp = (process.env.ADMIN_WHATSAPP || "6281234567890").replace(/\D/g, "");

  await prisma.storeSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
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
}

async function backfillSampleMedia() {
  let updated = 0;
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
      updated += 1;
    }
  }
  if (updated > 0) {
    writeLog(`Backfill gambar thumbnail & katalog untuk ${updated} produk contoh.`);
  }
}

async function seedCatalogIfEmpty() {
  const existingProducts = await prisma.product.count();
  if (existingProducts > 0) {
    writeLog("Produk sudah ada, menjalankan backfill media contoh bila kosong.");
    await backfillSampleMedia();
    return;
  }

  const categoryMap = {};
  for (const cat of SAMPLE_CATEGORIES) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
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

async function main() {
  await ensureAdminUser();
  await ensureStoreSettings();
  await seedCatalogIfEmpty();
}

main()
  .catch((err) => {
    process.stderr.write(`[seed] Error: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
