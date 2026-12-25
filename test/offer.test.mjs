import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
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

const { buildOffer } = await import("../src/lib/offer.ts");
const { buildSolution, initialSelection, totalText, describeSolution } = await import("../src/composer/solution.ts");
const { rows } = await import("./offer-rows.mjs");

const catalog = buildOffer(rows);
const solve = (change) => buildSolution(catalog, { ...initialSelection(catalog), ...change });

test("the level price holds at its starting quantity", () => {
  assert.equal(solve({ plan: "grow", variant: "service_only" }).total, 421200);
  assert.equal(solve({ plan: "grow", variant: "all_inclusive" }).total, 518400);
  assert.equal(solve({ plan: "partner", variant: "service_only" }).total, 1101600);
});

test("changing publications swaps the starting block for the chosen one", () => {
  assert.equal(solve({ plan: "grow", variant: "service_only", quantities: { social: 16 } }).total, 421200 - 97200 + 194400);
  assert.equal(solve({ plan: "grow", variant: "service_only", quantities: { social: 4 } }).total, 421200);
});

test("a year charges eleven adjusted months", () => {
  const month = solve({ plan: "grow", variant: "service_only", quantities: { social: 12 } });
  const year = solve({ plan: "grow", variant: "service_only", term: "annual", quantities: { social: 12 } });
  assert.equal(year.total, month.total * 11);
});

test("publications past sixteen go by groups of sixteen", () => {
  assert.equal(solve({ quantities: { social: 32 } }).total, 2 * 194400);
});

test("one-time work stays out of the monthly total", () => {
  const solution = solve({ plan: "base", variant: "service_only", quantities: { optimization: 30 } });
  assert.equal(solution.total, 129600);
  assert.equal(solution.once, 486000);
  assert.match(totalText(solution), /129\.600 al mes \+ \$\s486\.000/);
});

test("loose pieces are monthly only and the free assessment asks for a quote", () => {
  const solution = solve({ term: "annual", quantities: { assessment: 1 } });
  assert.equal(solution.term, "monthly");
  assert.equal(solution.total + solution.once, 0);
  assert.equal(solution.action, "quote");
  assert.match(describeSolution(solution), /A tu medida/);
});

test("the summary says which variant and the social conditions", () => {
  assert.match(describeSolution(solve({ plan: "grow", variant: "all_inclusive" })), /Nivel Crecer, todo incluido mes a mes/);
});

test("the free assessment on its own reads as free", () => {
  assert.equal(totalText(solve({ quantities: { assessment: 1 } })), "Gratis");
});

test("without the offer everything is quoted", () => {
  for (const products of [[], [{ name: "Otra cosa", price: "0.00", custom_fields: [] }]]) {
    const empty = buildOffer(products);
    const solution = buildSolution(empty, initialSelection(empty));
    assert.equal(totalText(solution), "Se cotiza");
    assert.equal(solution.action, "quote");
    assert.equal(solution.total + solution.once, 0);
  }
});
