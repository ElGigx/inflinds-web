import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith(".") && !/\.[a-z]+$/.test(specifier)) {
      const url = new URL(`${specifier}.ts`, context.parentURL);
      if (existsSync(url)) return { url: url.href, shortCircuit: true };
    }
    return next(specifier, context);
  },
});

const { buildServices } = await import("../src/lib/services-offer.ts");
const { buildSolution, initialSelection, solutionParts, describeProposal } = await import("../src/composer/solution.ts");
const { productGuide } = await import("../src/lib/product-guide.ts");
const { rows } = await import("./offer-rows.mjs");

const pages = [
  { name: "Landing", slug: "landing-page", price: "700000.00" },
  { name: "Landing a la medida", slug: "landing-page-a-la-medida", price: "800000.00", variants: [{ price: "1900000.00", is_active: true }] },
  { name: "Sitio", slug: "sitio-informativo", price: "1200000.00" },
  { name: "Dominio", reference: "INF-REN-COM", price: "80000.00" },
  { name: "Página", slug: "pagina-adicional-simple", price: "50000.00" },
];
const links = [{ id: "product:learn", label: "Learn", href: "/products/learn/", action: "Ver", detail: "Academia" }];
const catalog = buildServices(rows, [...pages, ...rows], links);
const extra = (id) => catalog.extras.find((item) => item.id === id);
const solve = (change) => buildSolution(catalog, { ...initialSelection(catalog), ...change });
const clean = (value) => String(value).replace(/\s/g, " ");
const read = (name) => readFileSync(new URL(`../src/${name}`, import.meta.url), "utf8");

test("sites take their price from the catalog and only one can stay", () => {
  assert.equal(extra("site:landing").price, 700000);
  assert.equal(extra("site:sitio-informativo").price, 1200000);
  assert.ok(["site:landing", "site:landing:custom", "site:sitio-informativo", "site:ecommerce"].every((id) => extra(id).exclusive === "site"));
  assert.equal(clean(extra("site:landing:custom").quote), "$ 800.000 a $ 1.900.000");
});

test("without a catalog price the service is quoted and never invents a figure", () => {
  assert.equal(extra("site:ecommerce").price, null);
  const empty = buildServices([], [], []);
  assert.ok(empty.extras.length > 0);
  assert.ok(empty.extras.every((item) => item.price == null && !item.quote));
});

test("one-time and monthly never become a single figure", () => {
  const parts = solutionParts(solve({ plan: "grow", quantities: { "site:landing": 1, "renewal:INF-REN-COM": 1 } }), catalog.proposal);
  assert.deepEqual(
    parts.map((part) => [part.label, clean(part.total)]),
    [
      ["De una vez", "$ 700.000"],
      ["Al mes", "$ 421.200"],
      ["Al año", "$ 80.000"],
    ],
  );
});

test("every service of the catalog lives in a visible group", () => {
  const groups = new Set(catalog.groups.map((group) => group.key));
  for (const item of catalog.extras) assert.ok(groups.has(item.group), item.id);
  for (const row of rows.filter((item) => /maintenance|repair|upgrade/.test(item.custom_fields.offer_family))) {
    assert.ok(catalog.extras.some((item) => item.group === "care" && item.id.endsWith(row.reference)), row.reference);
  }
});

test("the terms already decided are the ones shown", () => {
  assert.match(extra("site:landing").note, /5 días hábiles/);
  assert.match(extra("site:sitio-informativo").note, /10 días hábiles/);
  assert.match(extra("site:ecommerce").note, /15 días hábiles/);
  assert.match(catalog.groups[0].hint, /pago y tus materiales/);
  assert.match(catalog.proposal.note, /2 rondas/);
  assert.match(catalog.proposal.sent, /lunes a viernes, de 8 a\. m\. a 6 p\. m\./);
  assert.doesNotMatch(read("app/page.tsx"), /10 días hábiles/);
  assert.match(read("lib/site.ts").split("sitio-informativo")[0], /Entrega en 5 días hábiles/);
});

test("the full request fits in one message", () => {
  const quantities = Object.fromEntries(catalog.extras.filter((item) => !item.link && !item.scale && (!item.exclusive || item.id === "site:landing")).map((item) => [item.id, 1]));
  assert.ok(describeProposal(solve({ plan: "partner", quantities }), catalog.proposal, [["Qué vendes", "x".repeat(200)]]).length < 2000);
});

test("other products are oriented and ordinary sentences are not", () => {
  assert.match(productGuide("¿Qué es Merez?"), /merez\.co/);
  assert.match(productGuide("¿Puedo comprar en Llévalo?"), /llevalo\.shop/);
  assert.match(productGuide("Quiero entrar a Learn"), /invitación/);
  assert.equal(productGuide("Mi sitio está listo, llévalo a mi dominio"), null);
  assert.equal(productGuide("Quiero una tienda"), null);
});

test("the services texts promise no invoice, no tax and no billing holder", () => {
  const texts = ["services-offer", "product-guide", "promises", "composer-config"].map((name) => read(`lib/${name}.ts`)).join("\n");
  assert.doesNotMatch(texts, /factura|\bIVA\b|lo cobra Inflinds|S\.A\.S/i);
  assert.doesNotMatch(read("app/page.tsx"), /sin IVA/);
});

test("the conversation stays off unless it is turned on", () => {
  assert.match(read("lib/composer-config.ts"), /NEXT_PUBLIC_COMPOSER_CHAT === "on"/);
});

const MAIL = "renewal:INF-REN-MAIL15";
const mailbox = (rates, quantity) => {
  const data = buildServices(rows, [...rates, ...rows], links);
  const solution = buildSolution(data, { ...initialSelection(data), quantities: { [MAIL]: quantity } });
  return solution.lines.find((line) => line.id === MAIL).amount;
};
const single = { reference: "INF-REN-MAIL15", price: "1000.00" };
const volume = { reference: "INF-REN-MAIL15-5", price: "700.00" };

test("the mailbox rate follows the quantity", () => {
  assert.deepEqual([1, 4, 5, 6].map((quantity) => mailbox([single, volume], quantity)), [1000, 4000, 3500, 4200]);
});

test("a missing mailbox tier is quoted and never borrowed from the other one", () => {
  assert.deepEqual([4, 5].map((quantity) => mailbox([single], quantity)), [4000, null]);
  assert.deepEqual([4, 5].map((quantity) => mailbox([volume], quantity)), [null, 3500]);
});

test("a renewal takes its period from the catalog and is yearly when the catalog says nothing", () => {
  const period = (custom_fields) => {
    const data = buildServices(rows, [{ reference: "INF-REN-COM", price: "1000.00", custom_fields }, ...rows], links);
    return data.extras.find((item) => item.id === "renewal:INF-REN-COM").billing;
  };
  assert.deepEqual([{ billing_period: "annual" }, { billing_period: "one_off" }, {}].map(period), ["yearly", "once", "yearly"]);
});
