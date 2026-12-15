import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const built = join(root, ".next", "server", "app");

if (!existsSync(built)) {
  console.error("check-built-metadata: no build found at .next/server/app");
  process.exit(1);
}

function pages(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return pages(path);
    return entry.name.endsWith(".html") ? [path] : [];
  });
}

const failures = [];
let checked = 0;

for (const file of pages(built)) {
  const html = readFileSync(file, "utf8");
  if (relative(built, file).startsWith("_")) continue;
  if (/<meta[^>]*name="robots"[^>]*noindex/i.test(html)) continue;
  checked += 1;
  const name = relative(built, file).split(sep).join("/");
  if (!/<meta[^>]*property="og:image"[^>]*content="[^"]+"/i.test(html)) failures.push(`${name}: no og:image`);
  if (!/<meta[^>]*property="og:url"[^>]*content="[^"]+"/i.test(html)) failures.push(`${name}: no og:url`);
  if (!/<meta[^>]*name="twitter:image"[^>]*content="[^"]+"/i.test(html)) failures.push(`${name}: no twitter:image`);
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exit(1);
}

console.log(`check-built-metadata: ${checked} indexable pages carry og:image, og:url and twitter:image`);
