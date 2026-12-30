import { MEREZ_API, MEREZ_INGEST_KEY } from "@/lib/merez";
import { OFFER_CATEGORY, type CatalogProduct } from "@/lib/offer";

const MAX_PAGES = 20;

const pending = new Map<string, Promise<CatalogProduct[]>>();

async function fetchProducts(category: string): Promise<CatalogProduct[]> {
  if (!MEREZ_INGEST_KEY) return [];
  const signal = AbortSignal.timeout(6000);
  const found: CatalogProduct[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const query = new URLSearchParams({ per_page: "100", page: String(page), site_key: MEREZ_INGEST_KEY, ...(category ? { category } : {}) });
    const response = await fetch(`${MEREZ_API.replace(/\/$/, "")}/catalog/products?${query}`, { signal });
    if (!response.ok) throw new Error(String(response.status));
    const body = (await response.json()) as { data?: unknown; last_page?: number };
    if (Array.isArray(body.data)) found.push(...(body.data as CatalogProduct[]));
    if (page >= (body.last_page ?? 1)) break;
  }
  return found;
}

function products(category: string): Promise<CatalogProduct[]> {
  let request = pending.get(category);
  if (!request) {
    request = fetchProducts(category).catch(() => {
      pending.delete(category);
      return [];
    });
    pending.set(category, request);
  }
  return request;
}

export const offerProducts = () => products(OFFER_CATEGORY);

export const allProducts = () => products("");
