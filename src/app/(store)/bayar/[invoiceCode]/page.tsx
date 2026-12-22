import Link from "next/link";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import { CheckoutStepper } from "@/components/store/CheckoutStepper";
import { PaymentHelpAccordion } from "@/components/store/PaymentHelpAccordion";
import { QrisPaymentClient } from "@/components/store/QrisPaymentClient";

export const dynamic = "force-dynamic";

export default async function PaymentPage({
  params,
}: {
  params: Promise<{ invoiceCode: string }>;
}) {
  const { invoiceCode } = await params;

  return (
    <div className="space-y-5">
      <div className="mx-auto max-w-xl">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 transition-colors hover:text-zinc-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke katalog
        </Link>
      </div>
      <CheckoutStepper activeStep={2} />
      <QrisPaymentClient invoiceCode={invoiceCode} />
      <div className="mx-auto max-w-xl">
        <PaymentHelpAccordion />
      </div>
    </div>
  );
}
