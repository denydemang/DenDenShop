import Link from "next/link";
import {
  ArrowRight,
  Clock,
  Eye,
  Package,
  Receipt,
  Wallet,
  Warning,
} from "@phosphor-icons/react/dist/ssr";
import { prisma } from "@/lib/db";
import {
  formatDateTimeId,
  formatRupiah,
  formatViewCount,
  getOrderStatusMeta,
} from "@/lib/format";
import { expireStaleOrders } from "@/lib/orders";
import { getPublicStoreSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  await expireStaleOrders();

  const [
    settings,
    totalOrders,
    waitingOrders,
    paidAggregate,
    lowStockProducts,
    recentOrders,
    productViewsAggregate,
    topViewedProducts,
  ] = await Promise.all([
    getPublicStoreSettings(),
    prisma.order.count(),
    prisma.order.count({ where: { status: "WAITING_CONFIRMATION" } }),
    prisma.order.aggregate({
      where: { status: "PAID" },
      _sum: { totalAmount: true },
    }),
    prisma.product.findMany({
      where: { stock: { not: null, lte: 5 }, isActive: true },
      orderBy: { stock: "asc" },
      take: 5,
    }),
    prisma.order.findMany({
      include: { items: true },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
    prisma.product.aggregate({
      _sum: { viewCount: true },
    }),
    prisma.product.findMany({
      where: { isActive: true },
      orderBy: [{ viewCount: "desc" }, { createdAt: "desc" }],
      select: { id: true, title: true, slug: true, viewCount: true },
      take: 5,
    }),
  ]);

  const paidRevenue = paidAggregate._sum.totalAmount ?? 0;
  const totalProductViews = productViewsAggregate._sum.viewCount ?? 0;
  const maxProductView = Math.max(1, ...topViewedProducts.map((p) => p.viewCount));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900">
          Dashboard
        </h1>
        <p className="text-sm text-zinc-500">
          Ringkasan aktivitas toko dan pesanan terbaru.
        </p>
      </div>

      {!settings.qrisConfigured && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Warning className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" weight="fill" />
            <div>
              <p className="text-sm font-bold text-amber-950">
                QRIS Statis belum dikonfigurasi
              </p>
              <p className="text-xs text-amber-900">
                Masukkan string QRIS statis merchant Anda agar pembeli bisa langsung checkout.
              </p>
            </div>
          </div>
          <Link
            href="/admin/pengaturan"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800"
          >
            Atur QRIS
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-xs font-semibold">Omzet Lunas</span>
            <Wallet className="h-4 w-4 text-emerald-600" weight="bold" />
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold text-zinc-900 tabular-nums">
            {formatRupiah(paidRevenue)}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-xs font-semibold">Menunggu Konfirmasi</span>
            <Clock className="h-4 w-4 text-sky-600" weight="bold" />
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold text-zinc-900 tabular-nums">
            {waitingOrders}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-xs font-semibold">Total Pesanan</span>
            <Receipt className="h-4 w-4 text-teal-700" weight="bold" />
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold text-zinc-900 tabular-nums">
            {totalOrders}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="text-xs font-semibold">Stok Menipis (&le;5)</span>
            <Package className="h-4 w-4 text-amber-600" weight="bold" />
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold text-zinc-900 tabular-nums">
            {lowStockProducts.length}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs lg:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-zinc-900">Pesanan Terbaru</h2>
            <Link
              href="/admin/pesanan"
              className="text-xs font-semibold text-teal-700 hover:underline"
            >
              Lihat semua
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="py-10 text-center text-sm text-zinc-500">
              Belum ada pesanan masuk.
            </p>
          ) : (
            <ul className="divide-y divide-zinc-100">
              {recentOrders.map((order) => {
                const meta = getOrderStatusMeta(order.status);
                return (
                  <li
                    key={order.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3"
                  >
                    <div>
                      <p className="font-mono text-xs font-bold text-zinc-900">
                        {order.invoiceCode}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {order.customerName} | {formatDateTimeId(order.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.className}`}
                      >
                        {meta.label}
                      </span>
                      <span className="font-mono text-sm font-bold text-zinc-900 tabular-nums">
                        {formatRupiah(order.totalAmount)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs lg:col-span-4">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-zinc-900">Stok Perlu Dicek</h2>
            <Link
              href="/admin/produk"
              className="text-xs font-semibold text-teal-700 hover:underline"
            >
              Kelola
            </Link>
          </div>
          {lowStockProducts.length === 0 ? (
            <p className="py-10 text-center text-sm text-zinc-500">
              Semua stok produk aman.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {lowStockProducts.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-zinc-50 px-3.5 py-2.5 text-sm"
                >
                  <span className="truncate font-medium text-zinc-800">{p.title}</span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-xs font-bold ${
                      (p.stock ?? 0) <= 0
                        ? "bg-rose-100 text-rose-700"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {p.stock}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-zinc-900">
              Produk Paling Dilihat
            </h2>
            <p className="text-xs text-zinc-500">
              Total{" "}
              <strong className="font-mono text-zinc-800 tabular-nums">
                {totalProductViews.toLocaleString("id-ID")}
              </strong>{" "}
              kunjungan unik (dideduplikasi per IP/perangkat per hari WIB).
            </p>
          </div>
          <Link
            href="/admin/produk"
            className="text-xs font-semibold text-teal-700 hover:underline"
          >
            Semua produk
          </Link>
        </div>

        {topViewedProducts.length === 0 ? (
          <p className="py-6 text-center text-sm text-zinc-500">
            Belum ada produk aktif.
          </p>
        ) : (
          <ul className="space-y-3">
            {topViewedProducts.map((p) => {
              const widthPct =
                p.viewCount > 0 ? Math.max(4, Math.round((p.viewCount / maxProductView) * 100)) : 0;
              return (
                <li key={p.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <Link
                      href={`/produk/${p.slug}`}
                      target="_blank"
                      className="truncate font-medium text-zinc-800 hover:text-teal-700"
                    >
                      {p.title}
                    </Link>
                    <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-bold text-zinc-900 tabular-nums">
                      <Eye className="h-3.5 w-3.5 text-teal-700" weight="bold" />
                      {formatViewCount(p.viewCount)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                    <div
                      className="h-full rounded-full bg-teal-600 transition-all"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
