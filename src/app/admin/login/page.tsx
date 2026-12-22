import { Suspense } from "react";
import Link from "next/link";
import { Storefront } from "@phosphor-icons/react/dist/ssr";
import { LoginForm } from "@/components/admin/LoginForm";
import { getPublicStoreSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const settings = await getPublicStoreSettings();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-zinc-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-700 text-white shadow-xs">
            <Storefront className="h-6 w-6" weight="bold" />
          </span>
          <h1 className="mt-4 text-xl font-extrabold text-zinc-900">
            Admin Panel {settings.storeName}
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Masuk untuk mengelola produk, stok, pesanan, dan QRIS.
          </p>
        </div>

        <Suspense fallback={<div className="text-center text-sm text-zinc-500">Memuat form...</div>}>
          <LoginForm />
        </Suspense>

        <div className="mt-6 text-center">
          <Link href="/" className="text-xs font-medium text-zinc-500 hover:text-teal-700">
            Kembali ke halaman toko
          </Link>
        </div>
      </div>
    </div>
  );
}
