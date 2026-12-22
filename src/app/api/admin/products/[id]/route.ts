import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { slugify } from "@/lib/format";
import { serializeGalleryImages, serializeProduct } from "@/lib/products";
import { serializeCatalogVideos } from "@/lib/videos";
import { productSchema } from "@/lib/validators";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });
  }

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

  const nextSlug = slugify(parsed.data.slug || parsed.data.title) || existing.slug;
  const clash = await prisma.product.findFirst({
    where: { slug: nextSlug, id: { not: id } },
  });
  if (clash) {
    return NextResponse.json({ error: "Slug produk sudah digunakan." }, { status: 409 });
  }

  const categoryId = parsed.data.categoryId || null;
  if (categoryId) {
    const cat = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!cat) {
      return NextResponse.json({ error: "Kategori tidak ditemukan." }, { status: 400 });
    }
  }

  const product = await prisma.product.update({
    where: { id },
    data: {
      title: parsed.data.title,
      slug: nextSlug,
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

  return NextResponse.json({ product: serializeProduct(product) });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });
  }

  await prisma.product.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
