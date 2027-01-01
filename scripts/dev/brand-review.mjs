import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { brandTheme, contrast, readBrand } from "../../src/lib/client/brand.ts";

const ratio = (one, two) => Math.round(contrast(one, two) * 100) / 100;

export function brandReview(payload) {
  const brand = readBrand(payload);
  const vars = brandTheme(payload).vars;
  const used = (name) => vars[`--cp-${name}`];
  const main = brand.colors.brand ?? brand.color;
  const problems = [];
  const notes = [];
  if (!main) problems.push("no brand color: the panel falls back to neutral gray");
  if (!brand.logo.url) problems.push("no logo: the header shows the business name only");
  if (main && used("brand-text") !== main) notes.push(`brand color ${main} is not readable as text: the panel writes with ${used("brand-text")}`);
  if (brand.colors.ink && used("ink") !== brand.colors.ink) notes.push(`ink ${brand.colors.ink} was adjusted to ${used("ink")}`);
  if (brand.colors.paper && used("bg") !== brand.colors.paper) notes.push(`paper ${brand.colors.paper} was adjusted to ${used("bg")}`);
  if (ratio(used("action"), used("bg")) < 3) notes.push(`action button ${used("action")} barely separates from the background: it relies on its edge ${used("action-edge")}`);
  return {
    name: brand.name,
    contrast: { ink: ratio(used("ink"), used("bg")), brandText: ratio(used("brand-text"), used("bg")), action: ratio(used("on-action"), used("action")) },
    problems,
    notes,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv[2];
  if (!file) {
    console.error("usage: node scripts/dev/brand-review.mjs <brand.json>");
    process.exit(2);
  }
  const review = brandReview(JSON.parse(readFileSync(file, "utf8").replace(/^\uFEFF/, "")));
  console.log(JSON.stringify(review, null, 2));
  process.exit(review.problems.length ? 1 : 0);
}
