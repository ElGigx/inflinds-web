import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { brandTheme, contrast, readBrand } from "../src/lib/client/brand.ts";
import { INFLINDS_THEME, panelTheme } from "../src/lib/client/brand-inflinds.ts";
import { loadRequestTypes } from "../src/lib/client/request-types.ts";
import { troubled } from "../src/lib/client/rules.ts";

const brand = (colors, extra = {}) => ({ data: { name: "Muestra", colors, ...extra } });

const TEXT = [
  ["ink", ["bg", "surface", "tint", "chip", "mine", "human"]],
  ["muted", ["bg", "surface", "tint", "chip", "mine"]],
  ["brand-text", ["bg", "surface", "tint", "chip"]],
  ["error", ["bg", "surface", "tint", "chip"]],
  ["ok", ["bg", "surface", "tint", "chip", "ok-bg"]],
  ["account-ok", ["bg", "surface"]],
  ["account-bad", ["bg", "surface"]],
  ["warm", ["bg", "surface"]],
  ["on-brand", ["brand-text"]],
  ["ok-ink", ["ok-bg"]],
  ["avatar-ink", ["avatar-bg"]],
  ["ink", ["own"]],
  ["muted", ["own"]],
  ["night-ink", ["night"]],
  ["night-muted", ["night"]],
  ["night-hi", ["night"]],
  ["state-ink", ["state-bg"]],
  ["on-action", ["action"]],
];
const CONTROLS = [
  ["focus", ["bg", "surface", "tint", "chip"]],
  ["field-line", ["bg", "surface", "tint", "chip"]],
  ["write-line", ["bg", "surface"]],
  ["action-edge", ["bg", "surface", "tint"]],
  ["human-line", ["bg", "surface"]],
  ["state", ["bg", "surface"]],
  ["on-state", ["state"]],
  ["area-publish-ink", ["area-publish-bg"]],
  ["area-sell-ink", ["area-sell-bg"]],
  ["area-run-ink", ["area-run-bg"]],
  ["area-none-ink", ["area-none-bg"]],
  ["on-selected", ["selected"]],
];

const HARD = [
  {},
  { brand: "#ffd80a", ink: "#cccccc", paper: "#ffffff", accent: "#eeeeee" },
  { brand: "#d8b602", ink: "#1a1815", paper: "#faf7f2", accent: "#705d00" },
  { brand: "#111111", ink: "#222222", paper: "#000000" },
  { brand: "#808080", ink: "#808080", paper: "#808080", accent: "#808080" },
  { brand: "#ffffff", ink: "#ffffff", paper: "#101418" },
  { brand: "#0000ff", paper: "#ff0000" },
];

test("text reaches 4.5:1 and controls 3:1 whatever the brand brings", () => {
  for (const colors of HARD) {
    const { vars } = brandTheme(brand(colors));
    for (const [pairs, ratio] of [[TEXT, 4.5], [CONTROLS, 3]]) {
      for (const [front, backs] of pairs) {
        for (const back of backs) {
          const found = contrast(vars[`--cp-${front}`], vars[`--cp-${back}`]);
          assert.ok(found >= ratio, `${JSON.stringify(colors)} ${front} on ${back}: ${found.toFixed(2)}`);
        }
      }
    }
  }
});

test("a colour that already reads is not touched", () => {
  const { vars } = brandTheme(brand({ brand: "#1000df", ink: "#1a1b25", paper: "#fcf8ff" }));
  assert.equal(vars["--cp-brand-text"], "#1000df");
  assert.equal(vars["--cp-action"], "#1000df");
  assert.equal(vars["--cp-ink"], "#1a1b25");
});

test("a missing or incomplete brand is neutral and never Inflinds", () => {
  const theirs = new Set(["#faf6f0", "#1b1430", "#751cb4", "#7a2fb8", "#171130"]);
  for (const payload of [null, undefined, "x", [], {}, { data: {} }, { colors: { brand: 3 } }]) {
    const theme = brandTheme(payload);
    assert.equal(theme.logo, null);
    assert.equal(theme.provider, "tu proveedor");
    assert.equal(theme.vars["--cp-bg"], "#ffffff");
    assert.ok(!Object.values(theme.vars).some((value) => theirs.has(value) || /gradient|Raleway|Lato|font-/.test(value)), JSON.stringify(payload));
  }
});

test("the kit Merez sends for a site without brand counts as no brand", () => {
  const kit = { name: "Local", color: null, colors: { brand: "#4A2C14", ink: "#2B2622", paper: "#F6EFE4", accent: "#9C5517" }, typography: { display: "Alegreya", display_weight: 800, body: "Nunito", body_weight: 600 }, shape: "soft", logo: { url: null, on_dark_url: null } };
  assert.equal(brandTheme({ data: kit }).vars["--cp-bg"], "#ffffff");
  assert.equal(readBrand({ data: kit }).name, "Local");
});

test("values from outside cannot inject CSS or unsafe addresses", () => {
  const bad = "red;}body{display:none";
  const theme = brandTheme(brand({ brand: bad, ink: "url(https://evil.test/x)", paper: "#fff;x" }, { color: "#12", shape: "__proto__", typography: { display: 'a";}*{x:y', body: "var(--x)", display_weight: "800", body_weight: 4000 }, logo: { url: "javascript:alert(1)", on_dark_url: "data:image/svg+xml,x" } }));
  assert.equal(theme.logo, null);
  assert.ok(Object.values(theme.vars).every((value) => !/[;{}]|url\(|evil|javascript/.test(value)));
  for (const url of ["http://evil.test/l.png", "//evil.test/l.png", "/\\evil.test", "https://user:pw@evil.test/l.png", "relative.png"]) assert.equal(readBrand({ logo: { url } }).logo.url, null, url);
  for (const url of ["https://files.example.test/l.png", "/brand/l.svg", "http://localhost:3000/l.png"]) assert.equal(readBrand({ logo: { url } }).logo.url, url);
});

test("shape, fonts, weights and the logo for dark grounds come from the data", () => {
  const theme = brandTheme(brand({ paper: "#101010" }, { shape: "sharp", typography: { display: "Anton", display_weight: 400, body: "Hanken Grotesk", body_weight: 500 }, logo: { url: "/a.png", on_dark_url: "/b.png" } }));
  assert.equal(theme.vars["--cp-r-btn"], "0px");
  assert.equal(theme.vars["--cp-display-weight"], "400");
  assert.match(theme.vars["--cp-body"], /^"Hanken Grotesk", system-ui/);
  assert.equal(theme.logo, "/b.png");
});

test("Inflinds keeps its own look and every theme sets every variable the panel reads", () => {
  assert.equal(panelTheme(undefined), INFLINDS_THEME);
  assert.equal(INFLINDS_THEME.vars["--cp-action"], "linear-gradient(100deg,#D40385,#C2410C)");
  assert.equal(panelTheme("{broken").vars["--cp-bg"], "#ffffff");
  const css = readFileSync(new URL("../src/components/account/panel.css", import.meta.url), "utf8");
  const read = new Set([...css.matchAll(/var\((--cp-[a-z0-9-]+)/g)].map((match) => match[1]));
  for (const theme of [INFLINDS_THEME, brandTheme(null)]) assert.deepEqual([...read].filter((name) => !(name in theme.vars)), []);
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgb\(|--font-/i);
  const account = readFileSync(new URL("../src/components/account/AccountArea.tsx", import.meta.url), "utf8");
  const embed = account.slice(account.indexOf("const EMBED"), account.indexOf("interface AccountPageApi"));
  assert.doesNotMatch(embed, /#[0-9a-f]{3,8}\b|rgba?\(/i);
  for (const theme of [INFLINDS_THEME, brandTheme(null)]) assert.deepEqual([...embed.matchAll(/var\((--cp-[a-z0-9-]+)/g)].map((match) => match[1]).filter((name) => !(name in theme.vars)), []);
});

const failing = (status) => async () => {
  throw Object.assign(new Error("x"), { status });
};

test("parts today's server lacks stay quiet on 404 and speak up on 500 or no network", async () => {
  assert.deepEqual(await loadRequestTypes(failing(404), "/b"), { kind: "absent" });
  assert.deepEqual(await loadRequestTypes(failing(500), "/b"), { kind: "failed" });
  assert.equal(troubled(null), false);
  assert.equal(troubled({ status: 404 }), false);
  for (const status of [500, 503, 0]) assert.equal(troubled({ status }), true, String(status));
});

test("each optional route is read through the absent check", () => {
  const source = (name) => readFileSync(new URL(`../src/components/account/${name}.tsx`, import.meta.url), "utf8");
  const panel = source("ClientPanel");
  assert.match(panel, /project-starts/);
  assert.match(panel, /troubled\(starts\.error\) \|\| works\.failed/);
  const work = source("Work");
  assert.equal(work.match(/featureAbsent\(failure\.status\)/g).length, 2);
});
