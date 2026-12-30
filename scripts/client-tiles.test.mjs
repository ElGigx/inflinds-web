import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { SYSTEM_VARS } from "../src/lib/client/brand.ts";
import { FOLDER_MARKS, ISOTYPES, PART_ISOTYPES } from "../src/lib/client/isotypes.ts";

const SPRITE = new URL("../../merez-panel-meta/packages/ui/apps/core/sprite.svg", import.meta.url);
const MEREZ = {
  "area-sell-bg": [326.471, 80.952, 91.765],
  "area-sell-ink": [324.199, 96.791, 36.667],
  "area-run-bg": [273.103, 54.717, 89.608],
  "area-run-ink": [274.853, 71.579, 37.255],
  "area-publish-bg": [225, 73.684, 92.549],
  "area-publish-ink": [226.552, 57.426, 39.608],
  "area-assist-full": [109.286, 50, 21.961],
  "area-assist-bg": [109.286, 53.846, 89.804],
  "area-assist-ink": [109.286, 50, 21.961],
  "area-service-full": [212, 12, 45],
  "area-service-ink": [212, 12, 40],
  "tile-glyph": [40, 50, 100],
  "tile-count": [50.449, 100, 51.961],
  "tile-count-ink": [226, 40, 5],
};

function hex([hue, saturation, lightness]) {
  const [s, l] = [saturation / 100, lightness / 100];
  const channel = (n) => {
    const k = (n + hue / 30) % 12;
    return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
      .toString(16)
      .padStart(2, "0");
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}

const near = (one, two) => [1, 3, 5].every((at) => Math.abs(parseInt(one.slice(at, at + 2), 16) - parseInt(two.slice(at, at + 2), 16)) <= 1);

test("the type colours are the ones of the Merez panel", () => {
  for (const [name, value] of Object.entries(MEREZ)) assert.ok(near(SYSTEM_VARS[name], hex(value)), `${name} ${SYSTEM_VARS[name]} ${hex(value)}`);
});

test("every part and folder has its own drawing", () => {
  const used = [...Object.values(PART_ISOTYPES), ...Object.values(FOLDER_MARKS)];
  assert.equal(new Set(used).size, used.length);
  for (const name of used) assert.ok(ISOTYPES[name], name);
});

test("the drawings match the Merez sprite", { skip: !existsSync(SPRITE) }, () => {
  const sprite = readFileSync(SPRITE, "utf8");
  for (const [name, body] of Object.entries(ISOTYPES)) {
    const found = sprite.match(new RegExp(`<symbol id="${name}" viewBox="0 0 512 512">([\\s\\S]*?)</symbol>`));
    assert.equal(body, found?.[1].trim().replace(/>\s+</g, "><"), name);
  }
});

test("the service colour names what the provider lends and never a button, a notice or a state", () => {
  const css = readFileSync(new URL("../src/components/account/panel.css", import.meta.url), "utf8");
  const users = css.split("\n").filter((line) => line.includes("area-service"));
  assert.ok(users.length > 0);
  for (const line of users) assert.match(line, /^\.cp \.apps button\[data-category="service"\]/);
});
