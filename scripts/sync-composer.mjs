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
const list = (path) => git("ls-tree", "--name-only", `${commit}:${path}`).split("\n").filter(Boolean).sort();
const shared = [
  { from: origin, into: "", names: list(origin) },
  { from: "packages/ui/mascot", into: "mascot/", names: list("packages/ui/mascot") },
  { from: "packages/ui", into: "", names: ["mascot.css"] },
  { from: "packages/sdk/src/editor", into: "editor/", names: ["sanitize.ts"] },
];

rmSync(target, { recursive: true, force: true });
mkdirSync(new URL("mascot/", target), { recursive: true });
mkdirSync(new URL("editor/", target), { recursive: true });
const files = {};
for (const { from, into, names } of shared) {
  for (const name of names) {
    const body = git("show", `${commit}:${from}/${name}`)
      .replace(/\r\n/g, "\n")
      .replaceAll("../../../ui/mascot", "./mascot")
      .replaceAll("../editor/sanitize", "./editor/sanitize");
    writeFileSync(new URL(`${into}${name}`, target), body);
    files[`${into}${name}`] = createHash("sha256").update(body).digest("hex");
  }
}
writeFileSync(new URL("origin.json", target), `${JSON.stringify({ repository: "ElGigx/merez", path: origin, commit, files }, null, 2)}\n`);
console.log(`${Object.keys(files).length} archivos desde ${commit.slice(0, 8)}`);
