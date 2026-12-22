"use client";

import { FormEvent, useState } from "react";
import { PencilSimple, Plus, Trash, WarningCircle } from "@phosphor-icons/react";

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  sortOrder: number;
  _count: { products: number };
}

export function CategoriesManager({
  initialCategories,
}: {
  initialCategories: CategoryRow[];
}) {
  const [categories, setCategories] = useState<CategoryRow[]>(initialCategories);
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function startEdit(cat: CategoryRow) {
    setEditingId(cat.id);
    setName(cat.name);
    setTagline(cat.tagline || "");
    setSortOrder(String(cat.sortOrder));
    setError(null);
  }

  function resetForm() {
    setEditingId(null);
    setName("");
    setTagline("");
    setSortOrder("0");
    setError(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const url = editingId ? `/api/admin/categories/${editingId}` : "/api/admin/categories";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, tagline, sortOrder: Number(sortOrder) }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal menyimpan kategori.");
        setSaving(false);
        return;
      }

      if (editingId) {
        setCategories((prev) =>
          prev.map((c) => (c.id === editingId ? { ...c, ...json.category } : c))
        );
      } else {
        setCategories((prev) => [
          ...prev,
          { ...json.category, _count: { products: 0 } },
        ]);
      }
      resetForm();
    } catch {
      setError("Gagal menghubungi server.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(cat: CategoryRow) {
    if (!window.confirm(`Hapus kategori "${cat.name}"? Produk di dalamnya tidak akan terhapus.`)) {
      return;
    }
    const res = await fetch(`/api/admin/categories/${cat.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900">
          Kategori Produk
        </h1>
        <p className="text-sm text-zinc-500">
          Kelompokkan produk agar pembeli mudah mencari item di katalog.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="categoryName" className="mb-1 block text-xs font-semibold text-zinc-700">
              Nama Kategori
            </label>
            <input
              id="categoryName"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Template, E-Book, Lisensi"
              className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>
          <div className="w-full sm:w-28">
            <label htmlFor="categorySortOrder" className="mb-1 block text-xs font-semibold text-zinc-700">
              Urutan
            </label>
            <input
              id="categorySortOrder"
              type="number"
              min={0}
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 font-mono text-sm focus:border-teal-600 focus:outline-none"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" weight="bold" />
              {editingId ? "Simpan" : "Tambah"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border border-zinc-200 px-3.5 py-2 text-sm font-semibold text-zinc-600 hover:bg-zinc-50"
              >
                Batal
              </button>
            )}
          </div>
        </div>
        <div>
          <label htmlFor="categoryTagline" className="mb-1 block text-xs font-semibold text-zinc-700">
            Tagline Kategori <span className="font-normal text-zinc-400">(opsional, maks. 160 karakter)</span>
          </label>
          <input
            id="categoryTagline"
            type="text"
            maxLength={160}
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="Contoh: Template siap edit untuk kerja, bisnis, dan konten lebih cepat."
            className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
          />
        </div>
      </form>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
          <WarningCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="px-4 py-3">Nama</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3 text-center">Urutan</th>
              <th className="px-4 py-3 text-center">Produk</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {categories.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-zinc-500">
                  Belum ada kategori.
                </td>
              </tr>
            ) : (
              categories.map((cat) => (
                <tr key={cat.id} className="hover:bg-zinc-50/70">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-zinc-900">{cat.name}</p>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      {cat.tagline || "Belum ada tagline"}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-zinc-500">{cat.slug}</td>
                  <td className="px-4 py-3 text-center font-mono text-zinc-700">
                    {cat.sortOrder}
                  </td>
                  <td className="px-4 py-3 text-center text-zinc-700">
                    {cat._count.products}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(cat)}
                        aria-label={`Edit kategori ${cat.name}`}
                        className="rounded-lg p-1.5 text-zinc-600 hover:bg-zinc-100"
                      >
                        <PencilSimple className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(cat)}
                        aria-label={`Hapus kategori ${cat.name}`}
                        className="rounded-lg p-1.5 text-zinc-500 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
