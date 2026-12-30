import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { priceRange } from "../src/lib/price-range.ts";
import { RATE_SKUS } from "../src/lib/service-rates.ts";
import { rows } from "../test/offer-rows.mjs";

const OFFER_CATEGORY = "oferta-inflinds";
const QUOTED = /-a-la-medida$/;
const SOURCES = ["../src/lib/site.ts", "../src/app/page.tsx", "../src/app/pricing/page.tsx"];

export function pageSlugs() {
  const found = new Set();
  for (const source of SOURCES) {
    const text = readFileSync(new URL(source, import.meta.url), "utf8");
    for (const match of text.matchAll(/(?:catalogSlug|customSlug):\s*"([^"]+)"|<(?:CatalogPrice|CustomQuote) slug="([^"]+)"/g)) {
      found.add(match[1] ?? match[2]);
    }
  }
  return [...found];
}

const priced = (item) => Number.parseFloat(item?.price ?? "") > 0;

export async function checkCatalog({ api, key, origin, request = fetch }) {
  const read = async (category) => {
    const found = [];
    for (let page = 1; page <= 20; page++) {
      const query = new URLSearchParams({ per_page: "100", page: String(page), site_key: key, ...(category ? { category } : {}) });
      const response = await request(`${api.replace(/\/$/, "")}/catalog/products?${query}`, {
        headers: { Accept: "application/json", Origin: origin },
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new Error(`catalog answered ${response.status}`);
      const body = await response.json();
      if (Array.isArray(body.data)) found.push(...body.data);
      if (page >= (body.last_page ?? 1)) break;
    }
    return found;
  };
  const [all, offer] = await Promise.all([read(""), read(OFFER_CATEGORY)]);
  const bySlug = new Map(all.map((item) => [item.slug, item]));
  const byReference = new Map(offer.map((item) => [item.reference, item]));
  const slugs = pageSlugs();
  const missing = [];
  const different = [];
  for (const slug of slugs) {
    if (!QUOTED.test(slug)) {
      if (!priced(bySlug.get(slug))) missing.push(`price for ${slug}`);
      continue;
    }
    const range = priceRange(bySlug.get(slug));
    if (!range || range[0] === range[1]) missing.push(`price range for ${slug}`);
  }
  for (const sku of Object.values(RATE_SKUS)) {
    if (!priced(all.find((item) => item.reference === sku))) missing.push(`price for ${sku}`);
  }
  for (const row of rows) {
    const item = byReference.get(row.reference);
    if (!item) {
      missing.push(`offer item ${row.reference}`);
      continue;
    }
    if (row.price !== null && !priced(item)) missing.push(`price for ${row.reference}`);
    else if (row.price !== null && Number(item.price) !== Number(row.price)) different.push(`${row.reference}: ${item.price} instead of ${row.price}`);
    const absent = Object.keys(row.custom_fields).filter((field) => !item.custom_fields?.[field]);
    if (absent.length) missing.push(`fields of ${row.reference}: ${absent.join(", ")}`);
  }
  return { missing, different, checked: { slugs: slugs.length, offer: rows.length } };
}

async function main() {
  const api = process.env.MEREZ_API_URL;
  const key = process.env.MEREZ_INGEST_KEY;
  if (!api || !key) {
    console.error("Set MEREZ_API_URL and MEREZ_INGEST_KEY. There is no default address on purpose.");
    return 2;
  }
  try {
    const result = await checkCatalog({ api, key, origin: process.env.SITE_ORIGIN ?? "https://inflinds.com" });
    for (const line of result.missing) console.log(`missing ${line}`);
    for (const line of result.different) console.log(`differs ${line}`);
    console.log(`check:catalog: ${result.missing.length} missing, ${result.different.length} different (${result.checked.slugs} page slugs, ${result.checked.offer} offer items)`);
    return result.missing.length ? 1 : 0;
  } catch (error) {
    console.error(`check:catalog could not read the catalog: ${error.message}`);
    return 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = await main();
