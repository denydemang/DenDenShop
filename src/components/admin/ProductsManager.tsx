"use client";

import { FormEvent, useState } from "react";
import { Eye, Images, PencilSimple, Plus, Trash, WarningCircle, X } from "@phosphor-icons/react";
import type { PublicCategory, PublicProduct } from "@/lib/constants";
import { formatRupiah, formatViewCount, getStockMeta } from "@/lib/format";
import { ProductMediaEditor } from "./ProductMediaEditor";

interface ProductFormState {
  title: string;
  categoryId: string;
  price: string;
  description: string;
  imageUrl: string;
  galleryImages: string[];
  catalogVideos: string[];
  stockMode: "unlimited" | "limited";
  stockValue: string;
  isActive: boolean;
  isFeatured: boolean;
  deliveryInfo: string;
}

const EMPTY_FORM: ProductFormState = {
  title: "",
  categoryId: "",
  price: "",
  description: "",
  imageUrl: "",
  galleryImages: [],
  catalogVideos: [],
  stockMode: "unlimited",
  stockValue: "10",
  isActive: true,
  isFeatured: false,
  deliveryInfo: "",
};

function ProductRow({
  product,
  onEdit,
  onDelete,
}: {
  product: PublicProduct;
  onEdit: (product: PublicProduct) => void;
  onDelete: (product: PublicProduct) => void;
}) {
  const stockMeta = getStockMeta(product.stock);
  const catalogCount = product.galleryImages?.length ?? 0;
  const videoCount = product.catalogVideos?.length ?? 0;

  return (
    <tr className="hover:bg-zinc-50/70">
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          {product.imageUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={product.imageUrl}
              alt={product.title}
              className="h-11 w-14 shrink-0 rounded-lg border border-zinc-200 object-cover"
            />
          ) : (
            <div className="flex h-11 w-14 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-xs font-bold text-zinc-500">
              {product.title.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <p className="max-w-[260px] truncate font-semibold text-zinc-900">
              {product.title}
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px]">
              {product.isFeatured && (
                <span className="font-semibold text-teal-700">Unggulan</span>
              )}
              <span className="inline-flex items-center gap-1 text-zinc-500">
                <Images className="h-3 w-3" />
                {product.imageUrl ? "Thumb" : "Tanpa thumb"} + {catalogCount} katalog
                {videoCount > 0 ? ` + ${videoCount} video` : ""}
              </span>
            </div>
          </div>
        </div>
      </td>
      <td className="px-4 py-3 text-zinc-600">{product.category?.name || "-"}</td>
      <td className="px-4 py-3 text-right font-mono font-semibold text-zinc-900 tabular-nums">
        {formatRupiah(product.price)}
      </td>
      <td className="px-4 py-3">
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            product.stock === null
              ? "bg-zinc-100 text-zinc-700"
              : stockMeta.tone === "out"
              ? "bg-rose-50 text-rose-700"
              : stockMeta.tone === "low"
              ? "bg-amber-50 text-amber-800"
              : "bg-emerald-50 text-emerald-700"
          }`}
        >
          {product.stock === null ? "Unlimited" : product.stock}
        </span>
      </td>
      <td className="px-4 py-3 text-right">
        <span
          title={`${product.viewCount.toLocaleString("id-ID")} pengunjung unik (per hari)`}
          className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-zinc-700 tabular-nums"
        >
          <Eye className="h-3.5 w-3.5 text-zinc-400" weight="bold" />
          <span>{formatViewCount(product.viewCount)}</span>
        </span>
      </td>
      <td className="px-4 py-3">
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            product.isActive
              ? "bg-emerald-50 text-emerald-700"
              : "bg-zinc-100 text-zinc-500"
          }`}
        >
          {product.isActive ? "Aktif" : "Nonaktif"}
        </span>
      </td>
      <td className="px-4 py-3 text-right">
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => onEdit(product)}
            className="rounded-lg p-1.5 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
            aria-label={`Edit produk ${product.title}`}
          >
            <PencilSimple className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(product)}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-rose-50 hover:text-rose-600"
            aria-label={`Hapus produk ${product.title}`}
          >
            <Trash className="h-4 w-4" />
          </button>
        </div>
      </td>
    </tr>
  );
}

export function ProductsManager({
  initialProducts,
  categories,
}: {
  initialProducts: PublicProduct[];
  categories: PublicCategory[];
}) {
  const [products, setProducts] = useState<PublicProduct[]>(initialProducts);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError(null);
    setModalOpen(true);
  }

  function openEdit(product: PublicProduct) {
    setEditingId(product.id);
    setForm({
      title: product.title,
      categoryId: product.categoryId || "",
      price: String(product.price),
      description: product.description,
      imageUrl: product.imageUrl || "",
      galleryImages: product.galleryImages ?? [],
      catalogVideos: product.catalogVideos ?? [],
      stockMode: product.stock === null ? "unlimited" : "limited",
      stockValue: product.stock === null ? "10" : String(product.stock),
      isActive: product.isActive,
      isFeatured: product.isFeatured,
      deliveryInfo: product.deliveryInfo || "",
    });
    setError(null);
    setModalOpen(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const payload = {
      title: form.title,
      categoryId: form.categoryId || null,
      price: Number(form.price),
      description: form.description,
      imageUrl: form.imageUrl || null,
      galleryImages: form.galleryImages,
      catalogVideos: form.catalogVideos,
      stock: form.stockMode === "unlimited" ? null : Number(form.stockValue),
      isActive: form.isActive,
      isFeatured: form.isFeatured,
      deliveryInfo: form.deliveryInfo || null,
    };

    try {
      const url = editingId ? `/api/admin/products/${editingId}` : "/api/admin/products";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal menyimpan produk.");
        setSaving(false);
        return;
      }

      if (editingId) {
        setProducts((prev) => prev.map((p) => (p.id === editingId ? json.product : p)));
      } else {
        setProducts((prev) => [json.product, ...prev]);
      }
      setModalOpen(false);
    } catch {
      setError("Gagal menghubungi server.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(product: PublicProduct) {
    if (!window.confirm(`Hapus produk "${product.title}"?`)) return;
    const res = await fetch(`/api/admin/products/${product.id}`, { method: "DELETE" });
    if (res.ok) setProducts((prev) => prev.filter((p) => p.id !== product.id));
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900">
            Produk Digital
          </h1>
          <p className="text-sm text-zinc-500">
            Kelola katalog, harga, thumbnail, gambar katalog, dan stok produk Anda.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
        >
          <Plus className="h-4 w-4" weight="bold" />
          Tambah Produk
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-4 py-3">Produk</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3 text-right">Harga</th>
                <th className="px-4 py-3">Stok</th>
                <th className="px-4 py-3 text-right">Pengunjung</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {products.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-zinc-500">
                    Belum ada produk. Klik &quot;Tambah Produk&quot; untuk mulai berjualan.
                  </td>
                </tr>
              ) : (
                products.map((product) => (
                  <ProductRow
                    key={product.id}
                    product={product}
                    onEdit={openEdit}
                    onDelete={handleDelete}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Tutup modal produk"
            onClick={() => setModalOpen(false)}
            className="fixed inset-0 h-full w-full cursor-default bg-zinc-950/45"
          />
          <dialog
            open
            aria-label={editingId ? "Edit Produk" : "Tambah Produk Baru"}
            className="relative z-10 m-0 max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border-0 bg-white p-6 text-inherit shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
              <h2 className="text-lg font-bold text-zinc-900">
                {editingId ? "Edit Produk" : "Tambah Produk Baru"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup dialog"
                className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                <WarningCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="productTitle" className="mb-1 block text-xs font-semibold text-zinc-700">
                  Nama Produk *
                </label>
                <input
                  id="productTitle"
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="productCategory" className="mb-1 block text-xs font-semibold text-zinc-700">
                    Kategori
                  </label>
                  <select
                    id="productCategory"
                    value={form.categoryId}
                    onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                    className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
                  >
                    <option value="">Tanpa kategori</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="productPrice" className="mb-1 block text-xs font-semibold text-zinc-700">
                    Harga (Rupiah) *
                  </label>
                  <input
                    id="productPrice"
                    type="number"
                    required
                    min={1}
                    step={1}
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 font-mono text-sm focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-3.5">
                <p className="mb-2 text-xs font-semibold text-zinc-700">Pengaturan Stok</p>
                <div className="flex flex-wrap items-center gap-4">
                  <label className="inline-flex items-center gap-2 text-sm text-zinc-700">
                    <input
                      type="radio"
                      name="stockMode"
                      checked={form.stockMode === "unlimited"}
                      onChange={() => setForm({ ...form, stockMode: "unlimited" })}
                    />
                    Unlimited
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm text-zinc-700">
                    <input
                      type="radio"
                      name="stockMode"
                      checked={form.stockMode === "limited"}
                      onChange={() => setForm({ ...form, stockMode: "limited" })}
                    />
                    Stok terbatas
                  </label>
                  {form.stockMode === "limited" && (
                    <input
                      type="number"
                      aria-label="Jumlah stok terbatas"
                      min={0}
                      step={1}
                      required
                      value={form.stockValue}
                      onChange={(e) => setForm({ ...form, stockValue: e.target.value })}
                      className="w-28 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 font-mono text-sm focus:border-teal-600 focus:outline-none"
                    />
                  )}
                </div>
              </div>

              <ProductMediaEditor
                imageUrl={form.imageUrl}
                galleryImages={form.galleryImages}
                catalogVideos={form.catalogVideos}
                uploading={uploading}
                onThumbnailChange={(imageUrl) => setForm((prev) => ({ ...prev, imageUrl }))}
                onGalleryChange={(galleryImages) =>
                  setForm((prev) => ({ ...prev, galleryImages }))
                }
                onVideosChange={(catalogVideos) =>
                  setForm((prev) => ({ ...prev, catalogVideos }))
                }
                onUploadChange={setUploading}
                onError={setError}
              />

              <div>
                <label htmlFor="productDescription" className="mb-1 block text-xs font-semibold text-zinc-700">
                  Deskripsi Produk *
                </label>
                <textarea
                  id="productDescription"
                  rows={4}
                  required
                  minLength={10}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="productDeliveryInfo" className="mb-1 block text-xs font-semibold text-zinc-700">
                  Info Pengiriman Digital (opsional)
                </label>
                <input
                  id="productDeliveryInfo"
                  type="text"
                  value={form.deliveryInfo}
                  onChange={(e) => setForm({ ...form, deliveryInfo: e.target.value })}
                  placeholder="Misal: Link download dikirim via WhatsApp setelah verifikasi."
                  className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-6">
                <label className="inline-flex items-center gap-2 text-sm font-medium text-zinc-700">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  />
                  Tampilkan di toko (Aktif)
                </label>
                <label className="inline-flex items-center gap-2 text-sm font-medium text-zinc-700">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                  />
                  Tandai produk unggulan
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-zinc-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-zinc-600 hover:bg-zinc-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : editingId ? "Simpan Perubahan" : "Buat Produk"}
                </button>
              </div>
            </form>
          </dialog>
        </div>
      )}
    </div>
  );
}
