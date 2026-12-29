import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const checking = args.includes("--check");
const source = resolve(args.find((arg) => !arg.startsWith("--")) ?? process.env.UI_SOURCE ?? join(root, "..", "merez-unified", "packages", "ui"));
const contentDir = join(root, "src", "content", "design-system");
const fontsDir = join(root, "public", "fonts");
const styleDir = join(root, "src", "app", "ui");
const isotypeDir = join(root, "public", "design-system", "isotypes");

const REQUIRED = ["design-system.json", "package.json", "patterns/patterns.json", "patterns/navigation.json", "patterns/decisions.json", "patterns/method.json", "fonts/fonts.css", "motion.css", "apps/isotypes.json", "apps/core/sprite.svg", "scripts/isotype-rules.mjs"];
const absent = REQUIRED.filter((file) => !existsSync(join(source, file)));
if (absent.length > 0) {
  console.error(`sync-ui: the shared base at ${source} is missing or too old: ${absent.join(", ")}`);
  console.error("sync-ui: pass the path of an up to date packages/ui as argument or in UI_SOURCE");
  process.exit(1);
}

const HARD_TERMS = /c[oó]ndor|antifraude|gating|prompt|gigx|\bADR\b|margen|costo|cuota de|openai|deepseek|wompi|\bmiguel\b|gigxos|inflinds3|\b[a-z]:[\\/]/i;
const NEWS_TERMS = /miguel|decidi[oó]|eligi[oó]|cr[eé]ditos?\b|\bcr\b|merez-ui|precio|\$/i;
const INTERNAL_REF = /apps\/|packages\/|merez-ui|\.test\.|\.mjs|\bcheck-[a-z]+|\bADR-?\d+|ronda \d+|\bd\d{3}\b/i;
const NOVEDADES_FROM = "2026-12-07";

const issues = [];
const omitted = [];
const outputs = new Map();

function readJson(path) {
  return JSON.parse(readFileSync(join(source, path), "utf8"));
}

function write(dir, name, value) {
  outputs.set(join(dir, name), JSON.stringify(value, null, 2) + "\n");
}

function clean(text, where) {
  if (typeof text !== "string") return text;
  const sentences = text.replace(/\s*\((?:[^()]*(?:ADR|ronda)[^()]*)\)/gi, "").split(/(?<=[.;:])\s+/);
  const kept = sentences.filter((sentence) => !INTERNAL_REF.test(sentence));
  for (const sentence of sentences) if (INTERNAL_REF.test(sentence)) omitted.push(`${where}: ${sentence.slice(0, 120)}`);
  const out = kept.join(" ").trim();
  if (HARD_TERMS.test(out)) issues.push(`${where}: ${out.slice(0, 120)}`);
  return out;
}

function cleanList(list, where) {
  return (list ?? []).map((item, index) => clean(item, `${where}[${index}]`)).filter(Boolean);
}

const git = (args) => {
  try {
    return execFileSync("git", ["-C", source, ...args], { encoding: "utf8" }).trim();
  } catch {
    return "";
  }
};

const base = readJson("design-system.json");
const patternFile = readJson("patterns/patterns.json");
const navigation = readJson("patterns/navigation.json");
const decisions = readJson("patterns/decisions.json").decisions;
const methodFile = readJson("patterns/method.json");
const pkg = readJson("package.json");

const rules = [
  ...patternFile.rules.map((rule) => ({ id: rule.id, text: clean(rule.text, `rule ${rule.id}`) })),
].filter((rule) => rule.text);

const foundationRules = cleanList(base.rules, "foundation rule");
const antiPatterns = cleanList(base.antiPatterns, "anti-pattern");

const tokens = {
  version: pkg.version,
  meaning: base.meaning.map(({ name, description, light, dark }) => ({
    name,
    description: clean(description, `meaning ${name}`),
    light,
    dark,
  })),
  roles: base.roles,
  category: base.category,
  anchors: base.anchors,
  status: base.status,
  families: base.families,
  fonts: base.fonts,
  shape: base.shape,
};

const patterns = patternFile.patterns.map((pattern) => ({
  id: pattern.id,
  name: pattern.name,
  summary: clean(pattern.summary, `${pattern.id}.summary`),
  whenToUse: cleanList(pattern.whenToUse, `${pattern.id}.whenToUse`),
  anatomy: cleanList(pattern.anatomy, `${pattern.id}.anatomy`),
  states: cleanList(pattern.states, `${pattern.id}.states`),
  desktop: clean(pattern.desktop, `${pattern.id}.desktop`),
  phone: clean(pattern.phone, `${pattern.id}.phone`),
  accessibility: cleanList(pattern.accessibility, `${pattern.id}.accessibility`),
  yes: clean(pattern.yes, `${pattern.id}.yes`),
  no: clean(pattern.no, `${pattern.id}.no`),
  components: (pattern.components ?? []).filter((component) => component.status === "built").map((component) => component.name),
  rules: pattern.rules ?? [],
  updatedOn: pattern.updatedOn ?? pattern.decidedOn ?? null,
  status: pattern.status,
  statusNote: clean(pattern.statusNote, `${pattern.id}.statusNote`) ?? null,
  area: pattern.area ?? "panel",
}));

const method = {
  version: methodFile.version,
  updatedOn: methodFile.updatedOn,
  summary: clean(methodFile.summary, "method.summary"),
  pages: methodFile.pages.map((page) => ({
    id: page.id,
    title: clean(page.title, `method ${page.id}.title`),
    summary: clean(page.summary, `method ${page.id}.summary`),
    sections: page.sections.map((section) => ({
      title: clean(section.title, `method ${page.id}.section`),
      ordered: section.ordered === true,
      items: cleanList(section.items, `method ${page.id}.items`),
      table: section.table
        ? {
            head: cleanList(section.table.head, `method ${page.id}.head`),
            rows: section.table.rows.map((row, index) => cleanList(row, `method ${page.id}.row[${index}]`)),
          }
        : null,
    })),
  })),
};

const nav = {
  version: navigation.version,
  levels: navigation.levels.map((level) => ({
    id: level.id,
    name: level.name,
    what: clean(level.what, `nav ${level.id}.what`),
    component: level.component,
    desktop: clean(level.desktop, `nav ${level.id}.desktop`),
    phone: clean(level.phone, `nav ${level.id}.phone`),
  })),
  rules: cleanList(
    navigation.rules.map((rule) => (typeof rule === "string" ? rule : (rule.text ?? ""))),
    "nav rule",
  ),
};

const dropped = [];
const news = decisions
  .filter((entry) => entry.status === "Vigente" && entry.date >= NOVEDADES_FROM)
  .filter((entry) => {
    const raw = `${entry.topic} ${entry.decision}`.replace(/\bADR-?\d+/g, "");
    if (HARD_TERMS.test(raw) || NEWS_TERMS.test(raw)) {
      dropped.push(entry.id);
      return false;
    }
    return true;
  })
  .map((entry) => ({
    id: entry.id,
    date: entry.date,
    topic: clean(entry.topic.replace(/\s*\([^)]*\)/g, ""), `${entry.id}.topic`),
    summary: clean(entry.decision, `${entry.id}.decision`),
  }))
  .filter((entry) => entry.summary && entry.topic)
  .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

const sourceInfo = {
  package: pkg.name,
  version: pkg.version,
  branch: git(["branch", "--show-current"]),
  commit: git(["rev-parse", "--short", "HEAD"]),
};

write(contentDir, "tokens.json", tokens);
write(contentDir, "patterns.json", { version: patternFile.version, patterns });
write(contentDir, "rules.json", { rules, foundation: foundationRules, antiPatterns });
write(contentDir, "navigation.json", nav);
write(contentDir, "method.json", method);
write(contentDir, "novedades.json", news);
write(contentDir, "source.json", sourceInfo);

const { loadSources, readSymbols, tokenHex } = await import(pathToFileURL(join(source, "scripts", "isotype-rules.mjs")).href);
const { rules: guide, palette } = loadSources(source);
const sprite = readFileSync(join(source, "apps", "core", "sprite.svg"), "utf8");
const art = {};
for (const entry of guide.apps) {
  const svg = readFileSync(join(source, "apps", entry.key, "isotype.svg"), "utf8").replace(/\r\n/g, "\n");
  art[entry.key] = svg.slice(svg.indexOf(">") + 1, svg.lastIndexOf("</svg>")).trim();
  outputs.set(join(isotypeDir, `${entry.key}.svg`), svg);
}
for (const entry of guide.web) outputs.set(join(isotypeDir, `${entry.key}.png`), readFileSync(join(source, "apps", entry.key, "isotype-192.png")));
outputs.set(join(isotypeDir, "sprite.svg"), sprite.replace(/\r\n/g, "\n"));

const tokenNames = [guide.colors.tile, guide.colors.glyph, guide.colors.dot, guide.colors.nightBorder.token, "leaf-400", ...Object.values(guide.colors.assist)];
for (const family of guide.colors.families) for (const { step } of guide.colors.steps) tokenNames.push(`${family.id}-${step}`);
const isotypes = {
  ...guide,
  hex: Object.fromEntries(tokenNames.map((name) => [name, tokenHex(palette, name)])),
  art,
  symbols: Object.fromEntries(readSymbols(sprite).map((symbol) => [symbol.id, symbol.body.replace(/\s*\n\s*/g, "").trim()])),
};
if (HARD_TERMS.test(JSON.stringify({ ...isotypes, art: null, symbols: null }))) issues.push("isotypes.json: carries a private term");
write(contentDir, "isotypes.json", isotypes);

for (const name of readdirSync(join(source, "fonts"))) {
  if (name.endsWith(".woff2")) outputs.set(join(fontsDir, name), readFileSync(join(source, "fonts", name)));
  else if (name.startsWith("OFL-")) outputs.set(join(fontsDir, name), readFileSync(join(source, "fonts", name), "utf8"));
}
outputs.set(join(styleDir, "fonts.css"), readFileSync(join(source, "fonts", "fonts.css"), "utf8").replace(/url\("\.\//g, 'url("/fonts/'));
outputs.set(join(styleDir, "motion.css"), readFileSync(join(source, "motion.css"), "utf8"));

if (issues.length > 0) {
  console.error("sync-ui: private terms found, nothing should be published until fixed:");
  for (const issue of issues) console.error(` - ${issue}`);
  process.exit(1);
}
if (dropped.length > 0) console.warn(`sync-ui: news dropped for private terms: ${dropped.join(", ")}`);
if (args.includes("--verbose")) for (const line of omitted) console.warn(`sync-ui: internal sentence omitted: ${line}`);

const summary = `${patterns.length} patterns, ${rules.length} rules, ${guide.apps.length} app isotypes, ${method.pages.length} method pages, ${news.length} news from ${sourceInfo.package}@${sourceInfo.version} (${sourceInfo.branch} ${sourceInfo.commit})`;
const lf = (value) => value.replace(/\r\n/g, "\n");

function differs(path, expected) {
  if (!existsSync(path)) return true;
  if (typeof expected !== "string") return !readFileSync(path).equals(expected);
  const actual = readFileSync(path, "utf8");
  if (path === join(contentDir, "source.json")) return JSON.parse(actual).version !== JSON.parse(expected).version;
  return lf(actual) !== lf(expected);
}

if (checking) {
  const stale = [...outputs].filter(([path, expected]) => differs(path, expected)).map(([path]) => relative(root, path).replaceAll("\\", "/"));
  const counted = git(["rev-list", "--count", "HEAD..origin/main", "--", "."]);
  const behind = counted === "" ? -1 : Number(counted);
  if (behind < 0) console.error("check:ui-sync: could not compare the source with origin/main");
  if (behind > 0) console.error(`check:ui-sync: the source is ${behind} commits behind origin/main in packages/ui; update it first`);
  if (stale.length > 0) {
    console.error("check:ui-sync: published files are behind packages/ui, run npm run sync:ui:");
    for (const path of stale) console.error(` - ${path}`);
  }
  if (behind !== 0 || stale.length > 0) process.exit(1);
  console.log(`check:ui-sync: up to date, ${summary}`);
} else {
  for (const [path, value] of outputs) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, value);
  }
  console.log(`sync-ui: ${summary}`);
}
