import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const build = join(root, ".next");

if (!existsSync(join(build, "routes-manifest.json"))) {
  console.error("No build found: run `npm run build` first.");
  process.exit(1);
}

const read = (file) => JSON.parse(readFileSync(join(build, file), "utf8"));
const routesManifest = read("routes-manifest.json");
const prerender = read("prerender-manifest.json");
const appPaths = read("app-path-routes-manifest.json");

const NOT_PAGES = new Set(["/_global-error", "/_not-found", "/feed.xml", "/llms.txt", "/robots.txt", "/sitemap.xml", "/icon.svg", "/opengraph-image.png", "/design-system/llms.txt", "/design-system/llms-full.txt", "/design-system/tokens.json", "/design-system/patterns.json", "/design-system/search-index.json", "/composer-index.json"]);

const isEmbeddedExample = (route) => route.startsWith("/design-system/examples/");

const NO_ENTRY_POINT = new Map([
  ["/account", "reached from /login/ once the person signs in; no link points to it today or on main"],
  ["/auth/google/done", "return address of the Google sign-in; no link points to it"],
]);

const REMOVED_PAGES_ON_MAIN = ["/tools/time-billing", "/tools/accounts-receivable"];

const trim = (path) => (path.length > 1 ? path.replace(/\/+$/, "") : path);

const redirects = new Map(
  routesManifest.redirects
    .filter((rule) => !rule.source.includes(":"))
    .map((rule) => [trim(rule.source), trim(rule.destination)]),
);

const pageRoutes = new Set(Object.keys(prerender.routes).filter((route) => !NOT_PAGES.has(route) && !isEmbeddedExample(route)));
for (const key of Object.keys(appPaths)) {
  if (!key.endsWith("/page") || key.includes("[")) continue;
  const route = trim(key.replace(/\/page$/, "").replace(/\/\([^/]+\)/g, "") || "/");
  if (!NOT_PAGES.has(route) && !isEmbeddedExample(route)) pageRoutes.add(route);
}

const htmlOf = (route) => {
  const file = join(build, "server", "app", route === "/" ? "index.html" : `${route.slice(1)}.html`);
  return existsSync(file) ? readFileSync(file, "utf8") : null;
};

const internalLinks = (html) => {
  const found = new Set();
  for (const match of html.matchAll(/<a\b[^>]*?\shref="([^"#?]*)(?:[#?][^"]*)?"/g)) {
    const href = match[1];
    if (!href.startsWith("/") || href.startsWith("//") || href.startsWith("/_next")) continue;
    if (/\.[a-z0-9]+$/i.test(href)) continue;
    found.add(trim(href));
  }
  return found;
};

const resolve = (route) => {
  const hops = [];
  let current = route;
  while (redirects.has(current) && hops.length < 5) {
    hops.push(current);
    current = redirects.get(current);
  }
  return { target: current, hops: hops.length };
};

const reachable = new Map([["/", ["/"]]]);
const queue = ["/"];
while (queue.length) {
  const route = queue.shift();
  const html = htmlOf(route);
  if (!html) continue;
  for (const link of internalLinks(html)) {
    const { target } = resolve(link);
    if (reachable.has(target)) continue;
    reachable.set(target, [...reachable.get(route), target]);
    queue.push(target);
  }
}

const expected = [...new Set([...pageRoutes, ...REMOVED_PAGES_ON_MAIN])].sort();
const failures = [];
const rows = [];

for (const route of expected) {
  if (route === "/") {
    rows.push(["/", "home", "-"]);
    continue;
  }
  if (NO_ENTRY_POINT.has(route)) {
    rows.push([route, "exempt", NO_ENTRY_POINT.get(route)]);
    continue;
  }
  const { target, hops } = resolve(route);
  if (redirects.has(route)) {
    if (hops !== 1) failures.push(`${route} redirects in ${hops} hops, expected 1`);
    if (!reachable.has(target)) failures.push(`${route} redirects to ${target}, which has no link path from /`);
    rows.push([route, `redirect ${hops} hop to ${target}`, reachable.has(target) ? reachable.get(target).join(" > ") : "NONE"]);
    continue;
  }
  const path = reachable.get(route);
  if (!path) failures.push(`${route} has no link path from /`);
  rows.push([route, path ? "ok" : "MISSING", path ? path.join(" > ") : "-"]);
}

const dangling = [...redirects].filter(([, destination]) => {
  const { target } = resolve(destination);
  return !pageRoutes.has(target) && !htmlOf(target);
});
for (const [from, destination] of dangling) failures.push(`redirect ${from} points to ${destination}, which is not a built route`);

const width = Math.max(...rows.map((row) => row[0].length));
for (const [route, status, path] of rows) console.log(`${route.padEnd(width)}  ${status.padEnd(34)}  ${path}`);

const reachableCount = rows.filter((row) => row[1] === "ok" || row[1].startsWith("redirect")).length;
console.log(`\nroutes checked: ${rows.length}, with a link path: ${reachableCount}, exempt: ${rows.filter((row) => row[1] === "exempt").length}`);

if (failures.length) {
  console.error(`\n${failures.length} failure(s):`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
console.log("link paths: ok");
