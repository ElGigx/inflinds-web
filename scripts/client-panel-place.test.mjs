import assert from "node:assert/strict";
import { test } from "node:test";
import { readPlace, writePlace } from "../src/lib/client/place.ts";

const home = { tab: "home", section: null, request: null, work: null, site: null };

test("every section and detail has its own address", () => {
  for (const place of [
    home,
    { ...home, tab: "payments" },
    { ...home, tab: "chat" },
    { ...home, tab: "requests" },
    { ...home, tab: "requests", request: 12 },
    { ...home, tab: "requests", request: "new" },
    { ...home, tab: "work", work: 9, site: 2 },
    { ...home, section: "security" },
  ])
    assert.deepEqual(readPlace(writePlace("", place)), place);
  assert.equal(writePlace("", home), "");
});

test("an unknown or broken address opens home", () => {
  for (const search of ["?tab=nope", "?tab=requests%3Cscript%3E", "?r=4", "?w=x"]) assert.deepEqual(readPlace(search), home, search);
  assert.deepEqual(readPlace("?tab=requests&r=abc&b=-1"), { ...home, tab: "requests" });
});

test("other parameters are kept and no text goes into the address", () => {
  assert.equal(writePlace("?google=ok&tab=chat&r=3", { ...home, tab: "payments" }), "?google=ok&tab=payments");
});
