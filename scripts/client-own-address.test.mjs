import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { homeLayout } from "../src/lib/client/panel-bar.ts";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const app = (key, area) => ({ key, label: key, icon: "file", area });
const slots = (rows) => rows.map((slot) => (slot.entry ? slot.entry.key : `[${slot.group.items.map((item) => item.key).join(" ")}]`));

test("the pinned account script is the one that confirms the destination", () => {
  const pinned = JSON.parse(read("src/lib/account-script.json"));
  const script = read(`public${pinned.url}`);
  assert.match(script, /destination_host/);
  assert.equal(`sha384-${createHash("sha384").update(script).digest("base64")}`, pinned.integrity);
});

test("service accesses stay loose when there is nothing else, and fold beside trade parts", () => {
  const service = [app("requests"), app("payments"), app("credits")];
  for (const wide of [false, true]) assert.deepEqual(slots(homeLayout(service, wide, [])), ["requests", "payments", "credits"]);
  assert.deepEqual(slots(homeLayout([app("customers", "sell"), ...service], false, [])), ["customers", "[requests payments credits]"]);
});

test("a client address sends other pages to its sign-in and tells an outage apart", () => {
  const proxy = read("src/proxy.ts");
  assert.match(proxy, /if \(ownHost\([^\n]+\)\) return NextResponse\.next\(\);\n\s+return NextResponse\.redirect\(new URL\("\/login\/"/);
  const gate = read("src/components/account/LoginGate.tsx");
  assert.match(gate, /reached \? "Sin panel activo" : "No pudimos cargar tu panel"/);
  assert.match(read("src/lib/client/panel-host.ts"), /reached: data !== undefined/);
});
