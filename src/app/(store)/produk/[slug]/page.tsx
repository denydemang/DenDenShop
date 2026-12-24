import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle, Images, PlayCircle, Sparkle } from "@phosphor-icons/react/dist/ssr";
import { ProductAdminContact } from "@/components/store/ProductAdminContact";
import { ProductArtwork } from "@/components/store/ProductArtwork";
import { ProductDetailActions } from "@/components/store/ProductDetailActions";
import { ProductGallery } from "@/components/store/ProductGallery";
import { ProductShareActions } from "@/components/store/ProductShareActions";
import { ProductViewTracker } from "@/components/store/ProductViewTracker";
import { prisma } from "@/lib/db";
import { formatRupiah, getStockMeta } from "@/lib/format";
import { buildProductMediaList, serializeProduct } from "@/lib/products";
import { getPublicStoreSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const [settings, rawProduct] = await Promise.all([
    getPublicStoreSettings(),
    prisma.product.findFirst({
      where: { slug, isActive: true },
      include: { category: { select: { id: true, name: true, slug: true } } },
    }),
  ]);

  if (!rawProduct) {
    notFound();
  }

  const product = serializeProduct(rawProduct);
  const media = buildProductMediaList(
    product.imageUrl,
    product.galleryImages,
    product.catalogVideos
  );
  const photoCount = media.filter((m) => m.kind !== "video").length;
  const videoCount = media.filter((m) => m.kind === "video").length;
  const stockMeta = getStockMeta(product.stock);
  const stockPercent =
    product.stock === null ? 100 : Math.max(4, Math.min(100, Math.round((product.stock / 25) * 100)));

  const relatedRaw = await prisma.product.findMany({
    where: { isActive: true, id: { not: product.id } },
    include: { category: { select: { id: true, name: true, slug: true } } },
    orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    take: 3,
  });
  const related = relatedRaw.map(serializeProduct);

  return (
    <div className="space-y-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 transition-colors hover:text-zinc-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke katalog
      </Link>

      <div className="grid grid-cols-1 gap-8 rounded-3xl border border-zinc-200 bg-white p-5 shadow-xs sm:p-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <ProductGallery
            title={product.title}
            items={media}
            categorySlug={product.category?.slug}
            categoryName={product.category?.name}
            layoutIdPrefix={`detail-${product.id}`}
          />
        </div>

        <div className="flex flex-col lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            {product.category && (
              <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-semibold text-zinc-700">
                {product.category.name}
              </span>
            )}
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                stockMeta.tone === "out"
                  ? "bg-rose-50 text-rose-700"
                  : stockMeta.tone === "low"
                  ? "bg-amber-50 text-amber-800"
                  : "bg-emerald-50 text-emerald-700"
              }`}
            >
              {stockMeta.label}
            </span>
            {product.isFeatured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
                <Sparkle className="h-3 w-3" weight="fill" />
                Unggulan
              </span>
            )}
            {photoCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-600">
                <Images className="h-3.5 w-3.5" />
                {photoCount} foto
              </span>
            )}
            {videoCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700">
                <PlayCircle className="h-3.5 w-3.5" weight="fill" />
                {videoCount} video
              </span>
            )}
            <ProductViewTracker
              productId={product.id}
              initialViewCount={product.viewCount}
              hidden
            />
          </div>

          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl">
            {product.title}
          </h1>

          <p className="mt-3 font-mono text-2xl font-extrabold text-teal-800 tabular-nums sm:text-3xl">
            {formatRupiah(product.price)}
          </p>

          {product.stock !== null && product.stock > 0 && (
            <div className="mt-3 space-y-1">
              <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-500">
                <span>Ketersediaan slot</span>
                <span className="font-mono text-zinc-800">Tersisa {product.stock}</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                <div
                  className={`h-full rounded-full transition-all ${
                    stockMeta.tone === "low" ? "bg-amber-500" : "bg-teal-600"
                  }`}
                  style={{ width: `${stockPercent}%` }}
                />
              </div>
            </div>
          )}

          <div className="mt-5 whitespace-pre-line text-sm leading-relaxed text-zinc-600">
            {product.description}
          </div>

          {product.deliveryInfo && (
            <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-teal-100 bg-teal-50/60 p-4 text-xs leading-relaxed text-teal-900">
              <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" weight="fill" />
              <div>
                <p className="font-semibold">Pengiriman Produk Digital</p>
                <p className="mt-0.5 text-teal-800">{product.deliveryInfo}</p>
              </div>
            </div>
          )}

          <div className="mt-auto space-y-4 pt-6">
            <ProductDetailActions product={product} />
            <ProductAdminContact
              storeName={settings.storeName}
              adminWhatsapp={settings.adminWhatsapp}
              productTitle={product.title}
              price={product.price}
              stock={product.stock}
              slug={product.slug}
            />
            <ProductShareActions
              title={product.title}
              price={product.price}
              slug={product.slug}
            />
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold tracking-tight text-zinc-900">
              Produk Lainnya
            </h2>
            <Link href="/" className="text-xs font-semibold text-teal-700 hover:underline">
              Lihat semua katalog
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {related.map((item) => (
              <Link
                key={item.id}
                href={`/produk/${item.slug}`}
                className="group overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs transition-all hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md"
              >
                <ProductArtwork
                  title={item.title}
                  imageUrl={item.imageUrl}
                  categorySlug={item.category?.slug}
                  categoryName={item.category?.name}
                />
                <div className="p-4">
                  <p className="line-clamp-1 text-sm font-bold text-zinc-900 group-hover:text-teal-700">
                    {item.title}
                  </p>
                  <p className="mt-1 font-mono text-sm font-extrabold text-teal-800 tabular-nums">
                    {formatRupiah(item.price)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
