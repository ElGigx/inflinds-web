export type ToolFormat = "cop" | "units" | "percent";

export function cop(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}

export function num(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1 }).format(value);
}

export function pct(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return `${num(value * 100)} %`;
}

export type PriceView = { short: string; full: string };

export function price(value: number): PriceView {
  const full = cop(value);
  if (!Number.isFinite(value) || value < 100000) return { short: full, full };
  const thousands = Math.round(value / 100) / 10;
  const [whole, decimal] = String(thousands).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const short = `$\u00a0${grouped}${decimal ? "," + decimal : ""}K`;
  return { short, full };
}
