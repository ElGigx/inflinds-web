import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const app = join(root, ".next", "server", "app");
const base = "https://inflinds.com";
const limit = 6144;

const oversize = {
  news: { max: 14000, reason: "split the decisions by month" },
  "foundations/isotypes": { max: 10000, reason: "split the catalog of isotypes from construction and color" },
  "panel-patterns/composer": { max: 7800, reason: "split behavior and accessibility from use" },
  "panel-patterns": { max: 7500, reason: "split the index of patterns by family" },
  "panel-patterns/list-page": { max: 7500, reason: "split behavior and accessibility from use" },
  "identity/visual": { max: 7200, reason: "split color and logo from motion, music and panel" },
};

const warnSize = process.argv.includes("--warn-size");
const failures = [];
const fail = (message) => failures.push(message);

const llmsFile = join(app, "design-system", "llms.txt.body");
if (!existsSync(llmsFile)) {
  console.error("check:markdown: build the site first");
  const hits = readdirSync(join(root, ".next"), { recursive: true }).map(String).filter((file) => /llms\.txt|foundations[\\/]+color/.test(file));
  console.error(`check:markdown: hits ${hits.slice(0, 40).join(" ")}`);
  for (const folder of [".next/output", ".next/server/route-cache", ".next/server/app/design-system/llms.txt", ".next/server/app/design-system/(app)"]) {
    const path = join(root, folder);
    console.error(`check:markdown: ${folder} -> ${existsSync(path) ? readdirSync(path).slice(0, 30).join(" ") : "missing"}`);
  }
  process.exit(1);
}
const llms = readFileSync(llmsFile, "utf8");

const markdownPath = (name) => join(app, "design-system", "markdown", `${name}.md.body`);
const htmlPath = (path) => join(app, `${path.replace(/^\/|\/$/g, "")}.html`);

const manifest = JSON.parse(readFileSync(join(root, ".next", "routes-manifest.json"), "utf8"));
function served(address) {
  return manifest.rewrites.beforeFiles.reduce((url, rewrite) => {
    const found = url.match(new RegExp(rewrite.regex));
    if (!found) return url;
    const names = [...rewrite.source.matchAll(/:(\w+)/g)].map((match) => match[1]);
    return rewrite.destination.replace(/:(\w+)/g, (_, name) => found[names.indexOf(name) + 1]);
  }, address);
}

function builtPages() {
  const folder = join(app, "design-system");
  const sections = ["identity", "method", "foundations", "components", "panel-patterns", "site-patterns"];
  return [
    "start",
    ...sections,
    "products",
    "resources",
    "news",
    ...sections.flatMap((section) =>
      readdirSync(join(folder, section))
        .filter((file) => file.endsWith(".html"))
        .map((file) => `${section}/${file.slice(0, -5)}`),
    ),
  ];
}

const entities = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (text) =>
  text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (whole, code) => {
    if (code[0] !== "#") return entities[code] ?? whole;
    return String.fromCodePoint(code[1] === "x" ? parseInt(code.slice(2), 16) : Number(code.slice(1)));
  });
const squash = (text) => text.replace(/\s+/g, " ").trim();

const htmlName = (name) => (name === "start" ? "design-system" : `design-system/${name}`);

function visibleFragments(html) {
  const start = html.indexOf("mx-auto max-w-4xl");
  const end = html.indexOf('<nav aria-label="Navegación del sistema de diseño"');
  if (start < 0 || end < start) return null;
  const content = html
    .slice(html.indexOf(">", start) + 1, end)
    .replace(/<div class="underline-tabs[^"]*" role="navigation"[\s\S]*?<\/div>/g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|svg|nav|button|figure|iframe)\b[\s\S]*?<\/\1>/g, "")
    .replace(/<dl class="divide-y divide-line rounded-xl[\s\S]*?<\/dl>/g, "")
    .replace(/<ul class="(option-row|underline-tabs)[\s\S]*?<\/ul>/g, "")
    .replace(/<a [^>]*class="link-sales[^"]*"[\s\S]*?<\/a>/g, "");
  return content
    .split(/<\/?(?:li|p|td|th|tr|pre|h[1-6]|div|ul|ol|table|thead|tbody|section|header|main|span|time|a|strong|dt|dd)\b[^>]*>/)
    .map((piece) => squash(decode(piece.replace(/<[^>]+>/g, ""))).replace(/^· /, ""))
    .filter((piece) => /[\p{L}\p{N}]{2}/u.test(piece));
}

const plain = (markdown) =>
  squash(
    markdown
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replaceAll("**", "")
      .replaceAll("\\|", "|"),
  );

const labels = new Set(["Token", "Claro", "Oscuro", "Contraste", "Valor", "Uso", "Comportamiento", "Código", "Accesibilidad", "Sistema de diseño", "by Inflinds", "Aa", "Empezar", "Relleno", "Claro", "Oscuro"]);
const redrawn = [/^Espacio: .*La escala se ve en/, /^(\d+px|sm|md|lg|xl|[23]xl|full|control|card)$/, /^Versión de la base:/, /^\/[\w./-]+$/, /^Luz de (Inflinds|Merez|Learn|Llévalo)$/];

const ids = new Map();
function hasAnchor(path, anchor) {
  const file = htmlPath(path);
  if (!ids.has(file)) ids.set(file, new Set([...readFileSync(file, "utf8").matchAll(/ id="([^"]+)"/g)].map((match) => match[1])));
  return ids.get(file).has(anchor);
}

function checkLink(from, url) {
  if (!url.startsWith(base)) return;
  const [path, anchor] = url.slice(base.length).split("#");
  if (anchor?.includes("<")) return;
  let found;
  if (path.startsWith("/design-system/") && path.endsWith(".md")) found = existsSync(markdownPath(path.slice("/design-system/".length, -3)));
  else if (path.endsWith("/")) found = existsSync(htmlPath(path));
  else found = existsSync(join(app, `${path}.body`)) || existsSync(join(root, "public", path));
  if (!found) fail(`${from}: broken link ${url}`);
  else if (anchor && path.endsWith("/") && !hasAnchor(path, anchor)) fail(`${from}: missing anchor ${url}`);
}

const linksIn = (text) => [...text.matchAll(/\]\(([^)\s]+)\)/g)].map((match) => match[1]);

for (const url of linksIn(llms)) checkLink("llms.txt", url);

const llmsBytes = Buffer.byteLength(llms, "utf8");
const oversized = (message) => (warnSize ? console.warn(`check:markdown: warning, ${message}`) : fail(message));
if (llmsBytes > limit) oversized(`llms.txt: ${llmsBytes} bytes, ceiling ${limit}`);

const markdownRoot = join(app, "design-system", "markdown");
const published = readdirSync(markdownRoot, { recursive: true })
  .map((file) => String(file).replaceAll("\\", "/"))
  .filter((file) => file.endsWith(".md.body"))
  .map((file) => file.slice(0, -".md.body".length));
const namesIn = (text) => linksIn(text).filter((url) => url.startsWith(`${base}/design-system/`) && url.endsWith(".md")).map((url) => url.slice(`${base}/design-system/`.length, -3));
const reached = new Set();
const queue = namesIn(llms);
while (queue.length > 0) {
  const name = queue.pop();
  if (reached.has(name) || !existsSync(markdownPath(name))) continue;
  reached.add(name);
  queue.push(...namesIn(readFileSync(markdownPath(name), "utf8")));
}
for (const name of published) if (!reached.has(name)) fail(`${name}: cannot be reached from llms.txt`);

const rules = JSON.parse(readFileSync(join(root, "src", "content", "design-system", "rules.json"), "utf8")).rules;
const privateWords = /\bmiguel\b|gigx|inflinds3|c[oó]ndor|\bADR\b|wompi|deepseek|openai/i;
const pages = builtPages();
const sizes = [];

function checkFile(name, markdown) {
  const target = served(`/design-system/${name}.md`);
  if (!existsSync(join(app, `${target}.body`))) fail(`${name}: its .md address is rewritten to ${target}, which is not built`);
  const bytes = Buffer.byteLength(markdown, "utf8");
  const ceiling = oversize[name]?.max ?? limit;
  if (bytes > ceiling) oversized(`${name}: ${bytes} bytes, ceiling ${ceiling}`);
  if (/<svg|<img|data:image/i.test(markdown.replace(/```[\s\S]*?```/g, ""))) fail(`${name}: carries an image`);
  if (privateWords.test(markdown)) fail(`${name}: carries a private word`);
  for (const url of linksIn(markdown)) checkLink(name, url);
  return bytes;
}

for (const name of pages) {
  if (!existsSync(markdownPath(name))) {
    fail(`${name}: has no .md`);
    continue;
  }
  const own = readFileSync(markdownPath(name), "utf8");
  const parts = published.filter((other) => namesIn(own).includes(other) && other.startsWith(`${name}-`));
  const texts = parts.map((part) => readFileSync(markdownPath(part), "utf8"));
  parts.forEach((part, index) => sizes.push({ name: part, html: 0, bytes: checkFile(part, texts[index]) }));
  const markdown = [own, ...texts].join("\n");
  const html = readFileSync(htmlPath(htmlName(name)), "utf8");
  sizes.push({ name, html: Buffer.byteLength(html, "utf8"), bytes: checkFile(name, own) });

  const alternate = html.match(/<link[^>]+type="text\/markdown"[^>]*>/)?.[0] ?? "";
  if (!alternate.includes(`href="${base}/design-system/${name}.md"`)) fail(`${name}: the HTML does not announce its .md`);

  const text = plain(markdown);
  const folded = text.toLowerCase();
  for (const rule of rules) {
    if (html.includes(`id="rule-${rule.id}"`) && !(text.includes(rule.id) && text.includes(squash(rule.text)))) fail(`${name}: missing rule ${rule.id}`);
  }
  const fragments = visibleFragments(html);
  if (!fragments?.length) fail(`${name}: the content area of the HTML was not found`);
  for (const fragment of fragments ?? []) {
    if (labels.has(fragment) || redrawn.some((pattern) => pattern.test(fragment))) continue;
    if (!folded.includes(fragment.toLowerCase())) fail(`${name}: missing text «${fragment.slice(0, 90)}»`);
  }
}

for (const name of Object.keys(oversize)) {
  if (!sizes.some((size) => size.name === name && size.bytes > limit)) fail(`${name}: the size exception is no longer needed`);
}

if (process.argv.includes("--sizes")) {
  for (const size of sizes) console.log(`${size.name}\t${size.html}\t${size.bytes}`);
}
if (failures.length > 0) {
  console.error(`check:markdown: ${failures.length} problems`);
  for (const failure of failures.slice(0, 60)) console.error(` - ${failure}`);
  process.exit(1);
}
const total = (key) => sizes.reduce((sum, size) => sum + size[key], 0);
console.log(`check:markdown: ${sizes.length} files, ${total("html")} bytes of HTML, ${total("bytes")} bytes of Markdown, ${Object.keys(oversize).length} size exceptions`);
