import assert from "node:assert/strict";
import { test } from "node:test";
import { checkCatalog, pageSlugs } from "../scripts/check-catalog.mjs";
import { rows } from "./offer-rows.mjs";
import { RATE_SKUS } from "../src/lib/service-rates.ts";

const answer = (products, status = 200) => async (url) => ({
  ok: status === 200,
  status,
  json: async () => ({ data: String(url).includes("category=") ? rows : [...products, ...rows] }),
});

const rateProducts = () => Object.values(RATE_SKUS).map((reference) => ({ reference, slug: reference.toLowerCase(), price: "1000.00" }));

const pageProducts = () => [
  ...rateProducts(),
  ...pageSlugs().map((slug) => ({ slug, price: "1000.00", variants: [{ price: "3000.00", is_active: true }] })),
];

const run = (request) => checkCatalog({ api: "http://catalog.test/api/v1", key: "test", origin: "http://site.test", request });

test("the page slugs include plans and extra pages", () => {
  for (const slug of ["landing-page", "sitio-informativo", "pagina-adicional-especial"]) {
    assert.ok(pageSlugs().includes(slug), slug);
  }
});

test("a complete catalog has nothing missing", async () => {
  assert.deepEqual((await run(answer(pageProducts()))).missing, []);
});

test("a missing renewal is reported", async () => {
  const products = pageProducts().filter((item) => item.reference !== RATE_SKUS.com);
  assert.deepEqual((await run(answer(products))).missing, [`price for ${RATE_SKUS.com}`]);
});

test("a custom plan without its upper price is reported", async () => {
  const products = pageProducts().map((item) =>
    item.slug === "landing-page-a-la-medida" ? { ...item, variants: [{ price: "3000.00", is_active: false }] } : item,
  );
  assert.deepEqual((await run(answer(products))).missing, ["price range for landing-page-a-la-medida"]);
});

test("a catalog without permission fails", async () => {
  await assert.rejects(run(answer([], 403)), /403/);
});
