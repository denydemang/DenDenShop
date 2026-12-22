import Link from "next/link";
import { ArrowSquareOut, Storefront, WhatsappLogo } from "@phosphor-icons/react/dist/ssr";
import {
  buildGeneralAdminMessage,
  buildWhatsappUrl,
  formatWhatsappDisplay,
} from "@/lib/whatsapp";

export function StoreFooter({
  storeName,
  tagline,
  adminWhatsapp,
  year,
}: {
  storeName: string;
  tagline: string;
  adminWhatsapp: string;
  year: number;
}) {
  const waUrl = buildWhatsappUrl(
    adminWhatsapp,
    buildGeneralAdminMessage(storeName)
  );

  return (
    <footer className="border-t border-zinc-200/80 bg-white">
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-5 rounded-2xl border border-zinc-200 bg-[#faf9f6] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white">
              <Storefront className="h-5 w-5" weight="bold" />
            </span>
            <div>
              <p className="text-sm font-extrabold text-zinc-900">
                Butuh bantuan sebelum membeli?
              </p>
              <p className="mt-0.5 text-xs text-zinc-600">
                {tagline || "Tim admin siap membantu cek stok, detail file, atau konfirmasi pembayaran QRIS."}
              </p>
              <p className="mt-1 font-mono text-[11px] font-semibold text-green-800">
                WhatsApp Admin: {formatWhatsappDisplay(adminWhatsapp)}
              </p>
            </div>
          </div>

          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-green-700"
          >
            <WhatsappLogo className="h-4 w-4" weight="fill" />
            <span>Chat Admin WhatsApp</span>
            <ArrowSquareOut className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-zinc-100 pt-4 text-xs text-zinc-500 sm:flex-row">
          <p>
            © {year} {storeName}. Build by konoha
          </p>
          <div className="flex items-center gap-4">
            <Link href="/" className="font-medium text-zinc-600 hover:text-teal-700">
              Katalog
            </Link>
            <Link href="/checkout" className="font-medium text-zinc-600 hover:text-teal-700">
              Checkout
            </Link>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-green-700 hover:text-green-800"
            >
              Kontak Admin
            </a>
            <Link href="/admin/login" className="text-zinc-400 hover:text-zinc-700">
              Panel Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
