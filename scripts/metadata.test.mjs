import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import {
  DESCRIPTION_MAX,
  DESCRIPTION_MIN,
  SHARE_IMAGE,
  TITLE_MAX,
  fitDescription,
  fitTitle,
  pageMetadata,
} from "../src/lib/page-metadata.ts";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const appDir = join(root, "src", "app");

function sources(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.(ts|tsx)$/.test(entry.name) ? [path] : [];
  });
}

const size = (text) => [...text].length;

test("no page defines openGraph by hand", () => {
  const offenders = sources(appDir)
    .filter((file) => relative(appDir, file) !== "layout.tsx")
    .filter((file) => /\bopenGraph\s*:/.test(readFileSync(file, "utf8")))
    .map((file) => relative(root, file).split(sep).join("/"));
  assert.deepEqual(offenders, []);
});

test("the root layout shares the brand image", () => {
  const layout = readFileSync(join(appDir, "layout.tsx"), "utf8");
  assert.match(layout, /images:\s*\[SHARE_IMAGE\]/);
});

test("every page metadata carries a complete open graph card", () => {
  const meta = pageMetadata({ title: "Servicios", description: "Seis líneas que se combinan según el problema.", path: "/services/" });
  assert.equal(meta.openGraph.url, "/services/");
  assert.equal(meta.openGraph.title, "Servicios");
  assert.equal(meta.openGraph.images[0].url, SHARE_IMAGE.url);
  assert.equal(meta.openGraph.images[0].width, 1200);
  assert.equal(meta.openGraph.images[0].height, 630);
  assert.equal(meta.twitter.images[0], SHARE_IMAGE.url);
  assert.equal(meta.alternates.canonical, "/services/");
});

test("a page can bring its own image and keeps the rest of the card", () => {
  const meta = pageMetadata({
    title: "Artículo",
    description: "Una descripción corta.",
    path: "/blog/x/",
    type: "article",
    image: { url: "https://media.example/x.png", alt: "x" },
  });
  assert.equal(meta.openGraph.images[0].url, "https://media.example/x.png");
  assert.equal(meta.openGraph.type, "article");
  assert.equal(meta.openGraph.siteName, "Inflinds");
});

test("descriptions always land inside the range", () => {
  for (let words = 1; words <= 60; words += 1) {
    const base = Array.from({ length: words }, (_, index) => `palabra${index % 7}`).join(" ");
    const result = fitDescription(base);
    assert.ok(size(result) >= DESCRIPTION_MIN, `short (${size(result)}) for ${words} words`);
    assert.ok(size(result) <= DESCRIPTION_MAX, `long (${size(result)}) for ${words} words`);
  }
});

test("a description already in range is untouched", () => {
  const text = "a".repeat(130);
  assert.equal(fitDescription(text), text);
});

test("titles stay at 60 letters with the site suffix", () => {
  assert.equal(fitTitle("Cuentas claras"), "Cuentas claras");
  const absolute = fitTitle("Compositor y su barra de herramientas · Sistema de diseño");
  assert.equal(typeof absolute, "object");
  assert.ok(size(absolute.absolute) <= TITLE_MAX);
  const clipped = fitTitle("Rehicimos Inflinds: tres frentes, seis servicios y una bitácora más larga todavía");
  assert.ok(size(clipped.absolute) <= TITLE_MAX);
});
