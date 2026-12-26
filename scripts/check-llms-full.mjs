import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const built = join(root, ".next", "server", "app", "design-system", "llms-full.txt.body");
const url = process.argv[2];

if (!url && !existsSync(built)) {
  console.error("check:llms: build the site first or pass the address of llms-full.txt");
  process.exit(1);
}

let text;
if (url) {
  const response = await fetch(url);
  if (!response.ok) {
    console.error(`check:llms: ${url} answered ${response.status}`);
    process.exit(1);
  }
  text = await response.text();
} else {
  text = readFileSync(built, "utf8");
}

const read = (name) => JSON.parse(readFileSync(join(root, "src", "content", "design-system", name), "utf8"));
const { patterns } = read("patterns.json");
const rules = read("rules.json");
const method = read("method.json");
const tokens = read("tokens.json");

const expected = [
  ...patterns.flatMap((pattern) => [
    `(${pattern.id})`,
    pattern.name,
    pattern.summary,
    pattern.desktop,
    pattern.phone,
    pattern.yes,
    pattern.no,
    ...pattern.whenToUse,
    ...pattern.anatomy,
    ...pattern.states,
    ...pattern.accessibility,
  ]),
  ...rules.rules.flatMap((rule) => [`- ${rule.id}: ${rule.text}`]),
  ...rules.foundation,
  ...rules.antiPatterns,
  ...method.pages.flatMap((page) => [
    page.title,
    ...page.sections.flatMap((section) => [...section.items, ...(section.table?.rows.map((row) => row.join(" | ")) ?? [])]),
  ]),
  ...tokens.meaning.map((token) => token.name),
  ...tokens.roles.map((token) => token.name),
];

const missing = expected.filter((value) => value && !text.includes(value));
if (missing.length > 0) {
  console.error(`check:llms: ${missing.length} pieces are missing`);
  for (const value of missing.slice(0, 20)) console.error(` - ${value}`);
  process.exit(1);
}
console.log(`check:llms: ${patterns.length} patterns, ${rules.rules.length} rules, ${expected.length} pieces, ${Buffer.byteLength(text, "utf8")} bytes`);
