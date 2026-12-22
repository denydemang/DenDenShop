import {
  BookOpen,
  Code,
  Package,
  Stack,
  Ticket,
} from "@phosphor-icons/react/dist/ssr";

const CATEGORY_STYLES: Record<
  string,
  { bg: string; ink: string; accent: string; Icon: typeof Package }
> = {
  template: {
    bg: "bg-teal-50",
    ink: "text-teal-900",
    accent: "text-teal-700",
    Icon: Stack,
  },
  "ebook-panduan": {
    bg: "bg-amber-50",
    ink: "text-amber-900",
    accent: "text-amber-700",
    Icon: BookOpen,
  },
  "source-code": {
    bg: "bg-slate-100",
    ink: "text-slate-900",
    accent: "text-slate-700",
    Icon: Code,
  },
  "voucher-lisensi": {
    bg: "bg-emerald-50",
    ink: "text-emerald-900",
    accent: "text-emerald-700",
    Icon: Ticket,
  },
};

export function ProductArtwork({
  title,
  imageUrl,
  categorySlug,
  categoryName,
  className = "aspect-[4/3]",
}: {
  title: string;
  imageUrl?: string | null;
  categorySlug?: string | null;
  categoryName?: string | null;
  className?: string;
}) {
  if (imageUrl) {
    return (
      <div className={`relative w-full overflow-hidden bg-zinc-100 ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  const style = (categorySlug && CATEGORY_STYLES[categorySlug]) || {
    bg: "bg-stone-100",
    ink: "text-stone-900",
    accent: "text-stone-600",
    Icon: Package,
  };
  const Icon = style.Icon;

  return (
    <div
      className={`relative flex w-full flex-col justify-between overflow-hidden p-5 ${style.bg} ${className}`}
    >
      <div className="flex items-center justify-between">
        <span
          className={`inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/85 shadow-xs ${style.accent}`}
        >
          <Icon className="h-5 w-5" weight="duotone" />
        </span>
        {categoryName && (
          <span
            className={`rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-semibold tracking-wide uppercase ${style.accent}`}
          >
            {categoryName}
          </span>
        )}
      </div>
      <p className={`line-clamp-2 text-base font-bold leading-snug tracking-tight ${style.ink}`}>
        {title}
      </p>
    </div>
  );
}
