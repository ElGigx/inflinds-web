import "server-only";

const API = (process.env.MEREZ_CONTENT_API_URL ?? process.env.NEXT_PUBLIC_MEREZ_API_URL ?? "https://api.merez.co/api/v1").replace(/\/$/, "");

const TIMEOUT_MS = 5000;

const MAX_PAGES = 20;

const CACHE_MS = 10 * 60 * 1000;

export const RATE_SKUS = {
  hosting: "INF-REN-HOST",
  mailbox: "INF-REN-MAIL15",
  mailboxVolume: "INF-REN-MAIL15-5",
  com: "INF-REN-COM",
  co: "INF-REN-CO",
} as const;

export type RateKey = keyof typeof RATE_SKUS;

export type ServiceRates = Record<RateKey, number | null>;

type CatalogPage = { data: { reference?: string | null; price?: string | number | null }[]; last_page?: number };

function emptyRates(): ServiceRates {
  return { hosting: null, mailbox: null, mailboxVolume: null, com: null, co: null };
}

function amount(price: string | number | null | undefined): number | null {
  const value = Number(price);
  return Number.isFinite(value) && value > 0 ? value : null;
}

let cached: { rates: ServiceRates; expires: number } | null = null;

export async function serviceRates(): Promise<ServiceRates> {
  const rates = emptyRates();
  const token = process.env.MEREZ_CATALOG_TOKEN;
  if (!token) return rates;
  const started = Date.now();
  if (cached && started < cached.expires) return cached.rates;
  cached = null;
  const keys = Object.keys(RATE_SKUS) as RateKey[];
  try {
    const signal = AbortSignal.timeout(TIMEOUT_MS);
    for (let page = 1; page <= MAX_PAGES; page++) {
      const response = await fetch(`${API}/catalog/products?per_page=100&page=${page}`, {
        headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
        cache: "no-store",
        signal,
      });
      if (!response.ok) return emptyRates();
      const body = (await response.json()) as CatalogPage;
      for (const item of body.data) {
        const key = keys.find((candidate) => RATE_SKUS[candidate] === item.reference);
        if (key) rates[key] = amount(item.price);
      }
      if (page >= (body.last_page ?? 1)) break;
    }
  } catch {
    return emptyRates();
  }
  cached = { rates, expires: started + CACHE_MS };
  return rates;
}
