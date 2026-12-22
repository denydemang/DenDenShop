import { Check } from "@phosphor-icons/react/dist/ssr";

const STEPS = [
  { step: 1, label: "Data Pembeli" },
  { step: 2, label: "Scan QRIS" },
  { step: 3, label: "Konfirmasi WA" },
];

export function CheckoutStepper({ activeStep }: { activeStep: 1 | 2 | 3 }) {
  return (
    <ol className="mx-auto flex max-w-xl items-center justify-between gap-2 rounded-2xl border border-zinc-200/80 bg-white px-4 py-3 shadow-xs">
      {STEPS.map((item, idx) => {
        const done = item.step < activeStep;
        const current = item.step === activeStep;
        return (
          <li key={item.step} className="flex flex-1 items-center gap-2 last:flex-none">
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold ${
                done
                  ? "bg-emerald-600 text-white"
                  : current
                  ? "bg-teal-700 text-white"
                  : "bg-zinc-100 text-zinc-400"
              }`}
            >
              {done ? <Check className="h-3.5 w-3.5" weight="bold" /> : item.step}
            </span>
            <span
              className={`hidden text-xs font-semibold sm:inline ${
                current ? "text-zinc-900" : done ? "text-emerald-700" : "text-zinc-400"
              }`}
            >
              {item.label}
            </span>
            {idx < STEPS.length - 1 && (
              <span
                className={`h-0.5 flex-1 rounded-full ${
                  done ? "bg-emerald-500" : "bg-zinc-200"
                }`}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
