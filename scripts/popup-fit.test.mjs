import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8").replace(/\r\n/g, "\n");
const pinned = JSON.parse(read("src/lib/account-script.json"));
const bundle = read(`public${pinned.url}`);

test("the pinned account script integrity matches the LF content", () => {
  const digest = "sha384-" + createHash("sha384").update(bundle).digest("base64");
  assert.equal(digest, pinned.integrity);
});

test("the pinned account script carries the popup contract", () => {
  assert.match(pinned.url, /merez-account-1\.(?:17\.(?:[4-9]|\d{2,})|(?:1[89]|[2-9]\d)\.\d+)\.js$/);
  for (const marker of ["merez-account:callback", "merez-account:completed", "merez.account.display", "data-popup", "is-popup"]) {
    assert.ok(bundle.includes(marker), marker);
  }
});

test("popup screens size to the window with compact header and no hero spacing", () => {
  assert.ok(bundle.includes(".inf.is-popup{min-height:100dvh"));
  assert.ok(bundle.includes(".inf.is-popup .site-header .container{min-height:44px}"));
  assert.ok(bundle.includes(".inf.is-popup .hero-glow{display:none}"));
  assert.ok(bundle.includes(".inf.is-popup .hero-in{padding-top:6px;padding-bottom:10px}"));
  assert.ok(!bundle.includes(".inf.is-popup{min-height:100vh"));
});

test("login and account pages fit the page to the popup window", () => {
  const fit = read("src/lib/account-popup.ts");
  assert.match(fit, /\.account-root\[data-popup\]\{display:block;height:100dvh;overflow-x:hidden;overflow-y:auto\}/);
  assert.match(fit, /html:has\(\.account-root\[data-popup\]\)[^"]*overflow:hidden/);
  for (const page of ["src/app/login/page.tsx", "src/app/account/page.tsx"]) {
    const source = read(page);
    assert.ok(source.includes('from "@/lib/account-popup"'), page);
    assert.ok(source.includes("HIDE_CHROME + POPUP_FIT"), page);
  }
});

test("the full-page layout rules stay unchanged", () => {
  assert.ok(bundle.includes(".inf{display:flex;flex-direction:column;min-height:100dvh"));
  assert.ok(bundle.includes(".inf.is-split"));
});
