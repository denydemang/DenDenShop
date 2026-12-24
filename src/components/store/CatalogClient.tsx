"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowSquareOut,
  FunnelSimple,
  MagnifyingGlass,
  WhatsappLogo,
  X,
} from "@phosphor-icons/react";
import type { PublicCategory, PublicProduct } from "@/lib/constants";
import { buildGameRequestMessage, buildWhatsappUrl } from "@/lib/whatsapp";
import { useCart } from "./CartProvider";
import { ProductCard } from "./ProductCard";
import { QuickViewModal } from "./QuickViewModal";

type SortMode = "featured" | "views_desc" | "price_asc" | "price_desc" | "title_asc";

export function CatalogClient({
  initialProducts,
  categories,
  storeName,
  adminWhatsapp,
}: {
  initialProducts: PublicProduct[];
  categories: PublicCategory[];
  storeName: string;
  adminWhatsapp: string;
}) {
  const { addItem, openDrawer } = useCart();
  const reduceMotion = useReducedMotion();

  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("featured");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [quickViewProduct, setQuickViewProduct] = useState<PublicProduct | null>(null);
  const [viewOverrides, setViewOverrides] = useState<Record<string, number>>({});

  const productsWithLiveViews = useMemo(
    () =>
      initialProducts.map((p) => {
        const override = viewOverrides[p.id];
        return override !== undefined && override > p.viewCount
          ? { ...p, viewCount: override }
          : p;
      }),
    [initialProducts, viewOverrides]
  );

  function handleViewCountChange(productId: string, nextCount: number) {
    setViewOverrides((prev) =>
      prev[productId] === nextCount || (prev[productId] ?? 0) > nextCount
        ? prev
        : { ...prev, [productId]: nextCount }
    );
  }

  const countBySlug = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of productsWithLiveViews) {
      if (p.category?.slug) {
        map.set(p.category.slug, (map.get(p.category.slug) ?? 0) + 1);
      }
    }
    return map;
  }, [productsWithLiveViews]);

  const activeCategory = useMemo(
    () => categories.find((cat) => cat.slug === selectedCategory) ?? null,
    [categories, selectedCategory]
  );

  const taggedCategories = useMemo(
    () => categories.filter((cat) => cat.tagline.trim().length > 0),
    [categories]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = productsWithLiveViews.filter((product) => {
      if (selectedCategory !== "all" && product.category?.slug !== selectedCategory) {
        return false;
      }
      if (onlyAvailable && product.stock !== null && product.stock <= 0) {
        return false;
      }
      if (!q) return true;
      return (
        product.title.toLowerCase().includes(q) ||
        product.description.toLowerCase().includes(q) ||
        (product.category?.name.toLowerCase().includes(q) ?? false)
      );
    });

    const sorted = [...list];
    if (sortMode === "views_desc") sorted.sort((a, b) => b.viewCount - a.viewCount);
    if (sortMode === "price_asc") sorted.sort((a, b) => a.price - b.price);
    if (sortMode === "price_desc") sorted.sort((a, b) => b.price - a.price);
    if (sortMode === "title_asc") sorted.sort((a, b) => a.title.localeCompare(b.title, "id"));
    return sorted;
  }, [productsWithLiveViews, selectedCategory, onlyAvailable, searchQuery, sortMode]);

  function handleAdd(product: PublicProduct) {
    const res = addItem({
      productId: product.id,
      slug: product.slug,
      title: product.title,
      price: product.price,
      imageUrl: product.imageUrl,
      stock: product.stock,
    });
    if (!res.ok) {
      setNotice(res.message || "Produk tidak dapat ditambahkan.");
      window.setTimeout(() => setNotice(null), 2600);
      return;
    }
    setAddedId(product.id);
    setNotice(`"${product.title}" masuk ke keranjang.`);
    window.setTimeout(() => {
      setAddedId((prev) => (prev === product.id ? null : prev));
    }, 1200);
    window.setTimeout(() => setNotice(null), 2600);
  }

  const tabs = [
    { slug: "all", name: "Semua", count: initialProducts.length },
    ...categories.map((cat) => ({
      slug: cat.slug,
      name: cat.name,
      count: countBySlug.get(cat.slug) ?? 0,
    })),
  ];

  return (
    <div className="space-y-6">
      {/* Category Pills with layoutId sliding indicator */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-zinc-200/80 bg-white p-1.5 shadow-xs">
          {tabs.map((tab) => {
            const active = selectedCategory === tab.slug;
            return (
              <button
                key={tab.slug}
                type="button"
                onClick={() => setSelectedCategory(tab.slug)}
                className={`relative rounded-xl px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                  active ? "text-white" : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="catalog-active-category"
                    transition={{ type: "spring", stiffness: 450, damping: 34 }}
                    className="absolute inset-0 rounded-xl bg-zinc-900"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  <span>{tab.name}</span>
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      active ? "text-zinc-300" : "text-zinc-400"
                    }`}
                  >
                    {tab.count}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-64">
            <MagnifyingGlass className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari produk digital..."
              aria-label="Cari produk digital"
              className="w-full rounded-xl border border-zinc-200 bg-white py-2 pl-10 pr-8 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
              >
                <X className="h-3.5 w-3.5" weight="bold" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="sortProducts" className="sr-only">
              Urutkan produk
            </label>
            <div className="relative">
              <FunnelSimple className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <select
                id="sortProducts"
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                className="rounded-xl border border-zinc-200 bg-white py-2 pl-8 pr-3 text-xs font-semibold text-zinc-800 focus:border-teal-600 focus:outline-none"
              >
                <option value="featured">Unggulan</option>
                <option value="views_desc">Paling Dilihat</option>
                <option value="price_asc">Harga Terendah</option>
                <option value="price_desc">Harga Tertinggi</option>
                <option value="title_asc">Nama A-Z</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setOnlyAvailable((v) => !v)}
              aria-pressed={onlyAvailable}
              className={`rounded-xl border px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                onlyAvailable
                  ? "border-teal-700 bg-teal-50 text-teal-800"
                  : "border-zinc-200 bg-white text-zinc-600 hover:text-zinc-900"
              }`}
            >
              Stok Tersedia
            </button>
          </div>
        </div>
      </div>

      {/* Category Tagline Strip */}
      <AnimatePresence mode="wait">
        {activeCategory ? (
          <motion.div
            key={`cat-banner-${activeCategory.slug}`}
            initial={reduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-2 rounded-2xl border border-teal-200/80 bg-teal-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <h2 className="text-base font-extrabold text-zinc-900">
                {activeCategory.name}
              </h2>
              {activeCategory.tagline && (
                <p className="mt-0.5 text-sm text-zinc-600">
                  {activeCategory.tagline}
                </p>
              )}
            </div>
            <span className="inline-flex w-fit shrink-0 items-center rounded-full border border-teal-200 bg-white px-3 py-1 font-mono text-xs font-semibold text-teal-800 tabular-nums">
              {countBySlug.get(activeCategory.slug) ?? 0} produk
            </span>
          </motion.div>
        ) : (
          taggedCategories.length > 0 && (
            <motion.div
              key="cat-tagline-grid"
              initial={reduceMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={{ duration: 0.2 }}
              className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
            >
              {taggedCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.slug)}
                  className="group rounded-2xl border border-zinc-200/90 bg-white p-4 text-left shadow-xs transition-colors hover:border-teal-300 hover:bg-teal-50/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-zinc-900 group-hover:text-teal-800">
                      {cat.name}
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-zinc-400 tabular-nums">
                      {countBySlug.get(cat.slug) ?? 0}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                    {cat.tagline}
                  </p>
                </button>
              ))}
            </motion.div>
          )
        )}
      </AnimatePresence>

      {/* Live Result Counter */}
      <div className="flex items-center justify-between text-xs text-zinc-500">
        <p>
          Menampilkan <strong className="font-mono text-zinc-800">{filtered.length}</strong> produk
          {selectedCategory !== "all" ? " pada kategori terpilih" : ""}
        </p>
        {(selectedCategory !== "all" || searchQuery || onlyAvailable) && (
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("all");
              setSearchQuery("");
              setOnlyAvailable(false);
            }}
            className="font-semibold text-teal-700 hover:underline"
          >
            Reset filter
          </button>
        )}
      </div>

      {/* Animated Toast */}
      <AnimatePresence>
        {notice && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 420, damping: 28 }}
            className="fixed bottom-6 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm font-medium text-white shadow-xl"
          >
            <span className="max-w-[260px] truncate">{notice}</span>
            <button
              type="button"
              onClick={openDrawer}
              className="rounded-lg bg-teal-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-teal-500"
            >
              Lihat
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center">
          <p className="text-base font-semibold text-zinc-900">
            Produk tidak ditemukan
          </p>
          <p className="mt-1 text-sm text-zinc-500">
            Coba kata kunci lain, atau request game langsung ke admin (estimasi pengerjaan 3 hari).
          </p>
          <a
            href={buildWhatsappUrl(
              adminWhatsapp,
              buildGameRequestMessage(storeName, searchQuery)
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-green-700"
          >
            <WhatsappLogo className="h-4 w-4" weight="fill" />
            <span>
              {searchQuery.trim()
                ? `Request "${searchQuery.trim()}" ke Admin`
                : "Request Game ke Admin"}
            </span>
            <ArrowSquareOut className="h-3.5 w-3.5" />
          </a>
        </div>
      ) : (
        <motion.div layout className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {filtered.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                storeName={storeName}
                adminWhatsapp={adminWhatsapp}
                justAdded={addedId === product.id}
                onAdd={handleAdd}
                onQuickView={setQuickViewProduct}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      <QuickViewModal
        product={quickViewProduct}
        storeName={storeName}
        adminWhatsapp={adminWhatsapp}
        onClose={() => setQuickViewProduct(null)}
        onViewCountChange={handleViewCountChange}
      />
    </div>
  );
}
