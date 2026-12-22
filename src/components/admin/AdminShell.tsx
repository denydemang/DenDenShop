"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowSquareOut,
  FolderOpen,
  Gear,
  List,
  Package,
  Receipt,
  SignOut,
  SquaresFour,
  Storefront,
  X,
} from "@phosphor-icons/react";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", Icon: SquaresFour },
  { href: "/admin/pesanan", label: "Pesanan", Icon: Receipt },
  { href: "/admin/produk", label: "Produk", Icon: Package },
  { href: "/admin/kategori", label: "Kategori", Icon: FolderOpen },
  { href: "/admin/pengaturan", label: "Pengaturan & QRIS", Icon: Gear },
];

export function AdminShell({
  adminName,
  adminEmail,
  storeName,
  children,
}: {
  adminName: string;
  adminEmail: string;
  storeName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  function isActive(href: string) {
    if (href === "/admin") return pathname === "/admin";
    return pathname.startsWith(href);
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-2.5 border-b border-zinc-200 px-5">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white">
          <Storefront className="h-4 w-4" weight="bold" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-extrabold text-zinc-900">{storeName}</p>
          <p className="text-[11px] font-medium text-zinc-500">Admin Panel</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {NAV_ITEMS.map(({ href, label, Icon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                active
                  ? "bg-teal-700 text-white shadow-xs"
                  : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" weight={active ? "fill" : "regular"} />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="space-y-2 border-t border-zinc-200 p-4">
        <Link
          href="/"
          target="_blank"
          className="flex items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
        >
          <span>Lihat Toko</span>
          <ArrowSquareOut className="h-3.5 w-3.5" />
        </Link>

        <div className="rounded-xl bg-zinc-50 px-3.5 py-2.5">
          <p className="truncate text-xs font-bold text-zinc-900">{adminName}</p>
          <p className="truncate text-[11px] text-zinc-500">{adminEmail}</p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50"
        >
          <SignOut className="h-3.5 w-3.5" />
          Keluar
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f6f6f4]">
      <aside className="hidden w-64 shrink-0 border-r border-zinc-200 bg-white lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Tutup navigasi admin"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 h-full w-full cursor-default bg-zinc-950/40"
          />
          <aside className="relative z-10 h-full w-64 bg-white shadow-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100"
              aria-label="Tutup menu"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-zinc-200 bg-white px-4 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-2 text-zinc-700 hover:bg-zinc-100"
            aria-label="Buka menu"
          >
            <List className="h-5 w-5" />
          </button>
          <span className="text-sm font-bold text-zinc-900">{storeName} Admin</span>
          <span className="w-9" />
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
