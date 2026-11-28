interface CardBrandBadgeProps {
  brand?: "VISA" | "MASTERCARD" | null;
}

export function CardBrandBadge({ brand }: CardBrandBadgeProps) {
  if (!brand) {
    return null;
  }

  if (brand === "VISA") {
    return (
      <span
        aria-label="VISA"
        className="inline-flex items-center rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-extrabold tracking-wider text-blue-800"
      >
        VISA
      </span>
    );
  }

  return (
    <span
      aria-label="MasterCard"
      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white"
    >
      <span className="inline-flex -space-x-1.5" aria-hidden="true">
        <span className="h-3.5 w-3.5 rounded-full bg-red-500/95" />
        <span className="h-3.5 w-3.5 rounded-full bg-amber-400/95" />
      </span>
      <span>MasterCard</span>
    </span>
  );
}
