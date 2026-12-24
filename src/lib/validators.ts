import { z } from "zod";
import { ORDER_STATUSES } from "./constants";
import { isValidProductImageUrl, MAX_GALLERY_IMAGES } from "./products";
import { isValidVideoUrl, MAX_CATALOG_VIDEOS } from "./videos";

const IMAGE_URL_ERROR =
  "URL gambar harus diawali http://, https://, /catalog/, atau hasil upload.";
const VIDEO_URL_ERROR =
  "URL video harus file .mp4/.webm/.ogg atau link YouTube/Vimeo yang valid.";

export const loginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid."),
  password: z.string().min(1, "Password wajib diisi."),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Nama kategori minimal 2 karakter.").max(60),
  slug: z.string().trim().max(80).optional(),
  tagline: z.string().trim().max(160, "Tagline maksimal 160 karakter.").default(""),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
});

export const productSchema = z.object({
  title: z.string().trim().min(3, "Judul produk minimal 3 karakter.").max(120),
  slug: z.string().trim().max(120).optional(),
  categoryId: z.string().trim().nullable().optional(),
  description: z.string().trim().min(10, "Deskripsi minimal 10 karakter.").max(5000),
  price: z.coerce
    .number()
    .int("Harga harus bilangan bulat.")
    .min(1, "Harga minimal Rp 1.")
    .max(999_999_999, "Harga terlalu besar."),
  imageUrl: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .optional()
    .refine((val) => !val || isValidProductImageUrl(val), IMAGE_URL_ERROR),
  galleryImages: z
    .array(
      z
        .string()
        .trim()
        .min(1)
        .max(500)
        .refine((val) => isValidProductImageUrl(val), IMAGE_URL_ERROR)
    )
    .max(MAX_GALLERY_IMAGES, `Maksimal ${MAX_GALLERY_IMAGES} gambar katalog per produk.`)
    .default([]),
  catalogVideos: z
    .array(
      z
        .string()
        .trim()
        .min(1)
        .max(500)
        .refine((val) => isValidVideoUrl(val), VIDEO_URL_ERROR)
    )
    .max(MAX_CATALOG_VIDEOS, `Maksimal ${MAX_CATALOG_VIDEOS} video katalog per produk.`)
    .default([]),
  stock: z.union([z.null(), z.coerce.number().int().min(0).max(1_000_000)]).optional(),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  deliveryInfo: z.string().trim().max(500).nullable().optional(),
});

export const createOrderSchema = z.object({
  customerName: z.string().trim().min(2, "Nama lengkap minimal 2 karakter.").max(100),
  customerPhone: z
    .string()
    .trim()
    .min(8, "Nomor WhatsApp tidak valid.")
    .max(20, "Nomor WhatsApp terlalu panjang.")
    .refine((val) => val.replace(/\D/g, "").length >= 8, "Nomor WhatsApp tidak valid."),
  customerEmail: z
    .string()
    .trim()
    .min(1, "Email wajib diisi.")
    .max(191, "Email maksimal 191 karakter.")
    .email("Format email tidak valid."),
  customerNote: z.string().trim().max(500).optional().or(z.literal("")),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        qty: z.coerce.number().int().min(1).max(99),
      })
    )
    .min(1, "Keranjang masih kosong.")
    .max(30, "Maksimal 30 jenis produk dalam satu transaksi."),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
});

export const storeSettingsSchema = z.object({
  storeName: z.string().trim().min(2, "Nama toko minimal 2 karakter.").max(80),
  tagline: z.string().trim().max(180).default(""),
  adminWhatsapp: z
    .string()
    .trim()
    .min(8, "Nomor WhatsApp admin tidak valid.")
    .max(20)
    .refine((val) => val.replace(/\D/g, "").length >= 8, "Nomor WhatsApp admin tidak valid."),
  qrisStaticString: z.string().trim().max(1500).default(""),
  orderExpiryMinutes: z.coerce.number().int().min(5).max(1440).default(60),
  waMessageTemplate: z.string().trim().min(10, "Template pesan minimal 10 karakter.").max(2000),
  announcementText: z.string().trim().max(240).default(""),
});

export const qrisPreviewSchema = z.object({
  qrisStaticString: z.string().trim().min(12, "String QRIS statis wajib diisi.").max(1500),
  amount: z.coerce.number().int().min(1).max(999_999_999).default(1000),
});
