import Link from "next/link";
import { ArrowLeft, MagnifyingGlass } from "@phosphor-icons/react/dist/ssr";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
        <MagnifyingGlass className="h-8 w-8" weight="duotone" />
      </span>
      <p className="mt-5 font-mono text-xs font-bold uppercase tracking-widest text-teal-700">
        404
      </p>
      <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl">
        Halaman tidak ditemukan
      </h1>
      <p className="mt-2 max-w-md text-sm text-zinc-500">
        Produk atau halaman yang Anda tuju mungkin sudah dipindahkan, dinonaktifkan, atau alamatnya salah.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
      >
        <ArrowLeft className="h-4 w-4" weight="bold" />
        Kembali ke Katalog
      </Link>
    </div>
  );
}
