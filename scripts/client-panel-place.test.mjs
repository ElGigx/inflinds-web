import assert from "node:assert/strict";
import { test } from "node:test";
import { keepPlace, readPlace, resumePlace, writePlace } from "../src/lib/client/place.ts";
import { accountSection } from "../src/lib/client/entry.ts";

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

test("account sections use a key the account script does not wipe, and old links still open", () => {
  assert.equal(writePlace("?tab=security", { ...home, section: "security" }), "?account=security");
  for (const search of ["?account=profile", "?tab=profile"]) {
    assert.equal(readPlace(search).section, "profile", search);
    assert.equal(accountSection(search), "profile", search);
  }
});

test("the place survives a new sign-in only for the same person", () => {
  const saved = keepPlace("?tab=requests&r=5&b=2&code=secret", "ana@example.test");
  assert.deepEqual(resumePlace(saved, "ana@example.test"), { ...home, tab: "requests", request: 5, site: 2 });
  assert.equal(resumePlace(saved, "otra@example.test"), null);
  assert.doesNotMatch(saved, /secret/);
  assert.deepEqual(resumePlace(keepPlace("?tab=payments", null), "ana@example.test"), { ...home, tab: "payments" });
});

test("only internal places are resumed", () => {
  assert.equal(keepPlace("", "ana@example.test"), null);
  assert.equal(keepPlace("?tab=https://evil.test&next=//evil.test", null), null);
  for (const saved of [null, "", "nope", "//evil.test", JSON.stringify({ who: null, search: "https://evil.test/" }), JSON.stringify({ who: null, search: 7 })]) assert.equal(resumePlace(saved, "ana@example.test"), null, String(saved));
});
