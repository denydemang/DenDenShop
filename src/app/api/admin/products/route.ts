import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { slugify } from "@/lib/format";
import { serializeGalleryImages, serializeProduct } from "@/lib/products";
import { serializeCatalogVideos } from "@/lib/videos";
import { productSchema } from "@/lib/validators";

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const products = await prisma.product.findMany({
    include: { category: { select: { id: true, name: true, slug: true } } },
    orderBy: [{ createdAt: "desc" }],
  });

  return NextResponse.json({ products: products.map(serializeProduct) });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Format JSON tidak valid." }, { status: 400 });
  }

  const parsed = productSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data produk tidak valid." },
      { status: 400 }
    );
  }

  const baseSlug = slugify(parsed.data.slug || parsed.data.title);
  if (!baseSlug) {
    return NextResponse.json({ error: "Slug produk tidak valid." }, { status: 400 });
  }
  const clash = await prisma.product.findUnique({ where: { slug: baseSlug } });
  const slug = clash ? `${baseSlug}-${Date.now().toString(36).slice(-4)}` : baseSlug;

  const categoryId = parsed.data.categoryId || null;
  if (categoryId) {
    const cat = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!cat) {
      return NextResponse.json({ error: "Kategori tidak ditemukan." }, { status: 400 });
    }
  }

  const product = await prisma.product.create({
    data: {
      title: parsed.data.title,
      slug,
      categoryId,
      description: parsed.data.description,
      price: parsed.data.price,
      imageUrl: parsed.data.imageUrl || null,
      galleryImages: serializeGalleryImages(parsed.data.galleryImages),
      catalogVideos: serializeCatalogVideos(parsed.data.catalogVideos),
      stock: parsed.data.stock === undefined ? null : parsed.data.stock,
      isActive: parsed.data.isActive,
      isFeatured: parsed.data.isFeatured,
      deliveryInfo: parsed.data.deliveryInfo || null,
    },
    include: { category: { select: { id: true, name: true, slug: true } } },
  });

  return NextResponse.json({ product: serializeProduct(product) }, { status: 201 });
}
