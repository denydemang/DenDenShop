import Link from "next/link";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import { CheckoutClient } from "@/components/store/CheckoutClient";
import { CheckoutStepper } from "@/components/store/CheckoutStepper";
import { getPublicStoreSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const settings = await getPublicStoreSettings();

  return (
    <div className="space-y-5">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 transition-colors hover:text-zinc-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Lanjut belanja
      </Link>
      <CheckoutStepper activeStep={1} />
      <CheckoutClient qrisConfigured={settings.qrisConfigured} />
    </div>
  );
}
