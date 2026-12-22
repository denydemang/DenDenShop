import { ProductsManager } from "@/components/admin/ProductsManager";
import { prisma } from "@/lib/db";
import { serializeProduct } from "@/lib/products";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const [rawProducts, categories] = await Promise.all([
    prisma.product.findMany({
      include: { category: { select: { id: true, name: true, slug: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, slug: true, tagline: true, sortOrder: true },
    }),
  ]);

  return (
    <ProductsManager
      initialProducts={rawProducts.map(serializeProduct)}
      categories={categories}
    />
  );
}
