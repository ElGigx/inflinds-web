import assert from "node:assert/strict";
import { test } from "node:test";
import { balanceNotice } from "../src/lib/client/credits.ts";

test("a balance notice is read with its three states", () => {
  for (const state of ["low", "empty", "recharge_failed"]) {
    assert.deepEqual(balanceNotice({ balance_notice: { state, title: "Aviso", body: "Texto" } }), { state, title: "Aviso", body: "Texto" });
  }
});

test("a missing, null or unknown balance notice shows nothing", () => {
  for (const value of [undefined, null, {}, { balance_notice: null }, { balance_notice: { state: "other", title: "Aviso" } }, { balance_notice: { state: "low", title: "" } }]) {
    assert.equal(balanceNotice(value), null);
  }
});
