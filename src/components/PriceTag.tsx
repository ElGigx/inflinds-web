import { price } from "@/lib/format";

export default function PriceTag({
  value,
  className = "",
  align = "left",
}: {
  value: number;
  className?: string;
  align?: "left" | "right";
}) {
  const view = price(value);
  if (view.short === view.full) return <span className={className}>{view.full}</span>;
  return (
    <span
      tabIndex={0}
      aria-label={view.full}
      className={`group relative inline-block cursor-help underline decoration-dotted decoration-1 underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-magenta ${className}`}
    >
      <span aria-hidden="true">{view.short}</span>
      <span
        role="tooltip"
        className={`pointer-events-none absolute top-full z-20 mt-2 ${align === "right" ? "right-0" : "left-0"} whitespace-nowrap rounded-lg bg-ink-900 px-3 py-2 text-sm font-bold text-white no-underline opacity-0 shadow-layer transition-opacity group-hover:opacity-100 group-focus:opacity-100`}
      >
        {view.full} COP
      </span>
    </span>
  );
}
