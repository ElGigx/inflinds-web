import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";

const source = process.argv[2];
const ref = process.argv[3] ?? "HEAD";
if (!source) {
  console.error("Uso: node scripts/sync-composer.mjs <ruta-al-repo-de-merez> [ref]");
  process.exit(1);
}

const git = (...args) => execFileSync("git", ["-C", source, ...args], { encoding: "utf8", maxBuffer: 8 * 1024 * 1024 });
const origin = "packages/sdk/src/composer";
const target = new URL("../src/composer/", import.meta.url);
const commit = git("rev-parse", ref).trim();
const names = git("ls-tree", "--name-only", `${commit}:${origin}`).split("\n").filter(Boolean).sort();

rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
const files = {};
for (const name of names) {
  const body = git("show", `${commit}:${origin}/${name}`).replace(/\r\n/g, "\n");
  writeFileSync(new URL(name, target), body);
  files[name] = createHash("sha256").update(body).digest("hex");
}
writeFileSync(new URL("origin.json", target), `${JSON.stringify({ repository: "ElGigx/merez", path: origin, commit, files }, null, 2)}\n`);
console.log(`${names.length} archivos desde ${commit.slice(0, 8)}`);
