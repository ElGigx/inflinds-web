import { checkoutTarget } from "./entry.ts";

export interface Credits {
  balance: number;
  creditCop: number;
  minimum: number;
  presets: { amount: number; credits: number }[];
  auto: { enabled: boolean; threshold: number; credits: number; card: string };
}

export interface Entry {
  id: number;
  credits: number;
  text: string;
  at: string;
}

export interface TopUp {
  id: number;
  amount_cop: number;
  credits: number;
  status: string;
  payment_status: string | null;
}

export type TopUpState = "paid" | "review" | "waiting" | "failed";

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const KEY = "inflinds.client.topup";
const DAY = 86400000;

const record = (value: unknown): Record<string, unknown> => (value && typeof value === "object" ? (value as Record<string, unknown>) : {});
const words = (value: unknown): string => (typeof value === "string" ? value.trim() : "");
const number = (value: unknown): number | null => (typeof value === "number" && Number.isFinite(value) ? value : null);
const list = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value.map(record) : []);

export function readCredits(value: unknown): Credits | null {
  const data = record(value);
  const balance = number(data.balance);
  if (balance === null) return null;
  const auto = record(data.auto_recharge);
  return {
    balance,
    creditCop: number(data.credit_cop) ?? 0,
    minimum: number(data.topup_min) ?? 0,
    presets: list(data.presets).flatMap((row) => {
      const amount = number(row.amount_cop);
      const credits = number(row.credits);
      return amount && credits !== null ? [{ amount, credits }] : [];
    }),
    auto: { enabled: auto.enabled === true, threshold: number(auto.threshold) ?? 0, credits: number(auto.credits) ?? 0, card: words(auto.card_last_four) },
  };
}

export function readEntries(value: unknown): { rows: Entry[]; more: boolean } {
  const data = record(value);
  return {
    rows: list(data.data).flatMap((row) => {
      const id = number(row.id);
      const credits = number(row.credits);
      return id !== null && credits !== null ? [{ id, credits, text: words(row.description) || "Movimiento", at: words(row.created_at) }] : [];
    }),
    more: (number(data.current_page) ?? 1) < (number(data.last_page) ?? 1),
  };
}

export function groupEntries(rows: Entry[]): (Entry & { times: number })[] {
  const groups = new Map<string, Entry & { times: number }>();
  for (const row of rows) {
    const key = `${row.at.slice(0, 10)}|${row.text}|${Math.sign(row.credits)}`;
    const group = groups.get(key);
    if (group) {
      group.credits += row.credits;
      group.times += 1;
    } else groups.set(key, { ...row, times: 1 });
  }
  return [...groups.values()];
}

export function wompiAddress(value: unknown): string | null {
  const data = record(value);
  const target = checkoutTarget(data.url);
  const amount = number(data.amount_in_cents);
  const [publicKey, reference, signature] = [words(data.public_key), words(data.reference), words(data.signature_integrity)];
  if (!target || !amount || !publicKey || !reference || !signature) return null;
  const url = new URL(target);
  url.searchParams.set("public-key", publicKey);
  url.searchParams.set("currency", words(data.currency) || "COP");
  url.searchParams.set("amount-in-cents", String(amount));
  url.searchParams.set("reference", reference);
  url.searchParams.set("signature:integrity", signature);
  if (words(data.redirect_url)) url.searchParams.set("redirect-url", words(data.redirect_url));
  return url.href;
}

export function rememberTopUp(store: Store, id: number, siteId: number, now = Date.now()): void {
  try {
    store.setItem(KEY, JSON.stringify({ id, siteId, until: now + DAY }));
  } catch {
    return;
  }
}

export function returningTopUp(store: Store, now = Date.now()): { id: number; siteId: number } | null {
  try {
    const data = JSON.parse(store.getItem(KEY) ?? "null") as { id?: unknown; siteId?: unknown; until?: unknown } | null;
    if (!data || typeof data.id !== "number" || typeof data.siteId !== "number" || typeof data.until !== "number" || data.until <= now) return null;
    return { id: data.id, siteId: data.siteId };
  } catch {
    return null;
  }
}

export function forgetTopUp(store: Store): void {
  try {
    store.removeItem(KEY);
  } catch {
    return;
  }
}

export function topUpState(row: Pick<TopUp, "status" | "payment_status">): TopUpState {
  if (["verified", "duplicate_payment", "duplicate_refunded", "credited", "approved", "paid"].includes(row.status)) return "paid";
  if (["rejected", "cancelled", "expired"].includes(row.status) || row.payment_status === "declined") return "failed";
  if (row.status === "payment_review" || row.payment_status) return "review";
  return "waiting";
}

export interface OpenTopUp {
  id: number;
  amount: number;
  payable: boolean;
}

export function readOpenTopUps(value: unknown): OpenTopUp[] {
  const rows = (value as { data?: unknown } | null)?.data;
  return (Array.isArray(rows) ? (rows as Record<string, unknown>[]) : []).flatMap((row) =>
    Number(row?.id) > 0 ? [{ id: Number(row.id), amount: Number(row.amount_cop) || 0, payable: row.payable === true }] : [],
  );
}

export interface BalanceNotice {
  state: "low" | "empty" | "recharge_failed";
  title: string;
  body: string;
}

export function balanceNotice(value: unknown): BalanceNotice | null {
  const data = record(record(value).balance_notice);
  const state = (["low", "empty", "recharge_failed"] as const).find((one) => one === data.state);
  const title = words(data.title);
  return state && title ? { state, title, body: words(data.body) } : null;
}
