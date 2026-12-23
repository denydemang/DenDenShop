import { CatalogClient } from "@/components/store/CatalogClient";
import { CustomRequestBanner } from "@/components/store/CustomRequestBanner";
import { HeroShowcase } from "@/components/store/HeroShowcase";
import { prisma } from "@/lib/db";
import { serializeProduct } from "@/lib/products";
import { getPublicStoreSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [settings, categories, rawProducts] = await Promise.all([
    getPublicStoreSettings(),
    prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, slug: true, tagline: true, sortOrder: true },
    }),
    prisma.product.findMany({
      where: { isActive: true },
      include: { category: { select: { id: true, name: true, slug: true } } },
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    }),
  ]);

  const products = rawProducts.map(serializeProduct);

  return (
    <div className="space-y-8">
      <HeroShowcase
        storeName={settings.storeName}
        tagline={settings.tagline}
        productCount={products.length}
        categoryCount={categories.length}
      />
      <CustomRequestBanner
        storeName={settings.storeName}
        adminWhatsapp={settings.adminWhatsapp}
      />
      <CatalogClient
        initialProducts={products}
        categories={categories}
        storeName={settings.storeName}
        adminWhatsapp={settings.adminWhatsapp}
      />
    </div>
  );
}
