import type { Guard } from "./work-parts.ts";

export interface Stocked {
  id: number;
  name: string;
  reference: string | null;
  stock: number | null;
  reorder_point: number | null;
  low: boolean;
}

export interface StockPage extends Guard {
  data: Stocked[];
  total: number;
  current_page: number;
  last_page: number;
  low_count: number;
  internal_only: boolean;
}

export type MovementType = "in" | "out" | "adjust";

export interface Movement {
  id: number;
  product_id: number;
  product: string | null;
  type: string;
  quantity: number;
  who: string | null;
  at: string | null;
  reason: string | null;
}

export interface MovementPage {
  data: Movement[];
  total: number;
}

export interface LevelView {
  text: string;
  tone: "unknown" | "out" | "low" | "ok";
}

export type MovementBody = { type: "in" | "out"; quantity: number } | { type: "adjust"; stock: number; reason: string };

export interface Attempt {
  body: string;
  key: string;
}

const MAX_UNITS = 1000000;

export const units = (value: number) => value.toLocaleString("es-CO");

export function levelView({ stock, low }: Pick<Stocked, "stock" | "low">): LevelView {
  if (stock === null) return { text: "Sin contar", tone: "unknown" };
  if (stock <= 0) return { text: "Agotado", tone: "out" };
  return low ? { text: `${units(stock)} · queda poco`, tone: "low" } : { text: units(stock), tone: "ok" };
}

export function movementBody(type: MovementType, raw: string, reason: string): { body: MovementBody; error?: undefined } | { error: string; body?: undefined } {
  const text = raw.trim();
  const value = /^\d+$/.test(text) ? Number(text) : null;
  const least = type === "adjust" ? 0 : 1;
  if (value === null || value < least || value > MAX_UNITS) return { error: type === "adjust" ? "Escribe cuánto hay." : "Escribe la cantidad." };
  if (type !== "adjust") return { body: { type, quantity: value } };
  const why = reason.trim();
  return why ? { body: { type, stock: value, reason: why } } : { error: "Cuenta por qué corriges la cantidad." };
}

export function attemptKey(last: Attempt | null, body: string, make: () => string): Attempt {
  return last && last.body === body ? last : { body, key: make() };
}

export function movementAmount({ quantity }: Pick<Movement, "type" | "quantity">): string {
  return `${quantity < 0 ? "−" : "+"}${units(Math.abs(quantity))}`;
}

const NAMES: Record<string, string> = { in: "Entró", out: "Salió", adjust: "Corregido" };

export const movementName = (type: string) => NAMES[type] ?? "Movimiento";

export function movementProblem(status: number, message: string, data: Record<string, unknown>): string {
  const errors = data.errors as Record<string, string[]> | undefined;
  const first = errors ? Object.values(errors)[0]?.[0] : undefined;
  if (first) return first;
  return status === 404 ? "No encontramos este producto. Puede que ya no exista." : message || "No pudimos registrarlo. Inténtalo de nuevo.";
}
