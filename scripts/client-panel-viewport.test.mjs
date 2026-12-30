import assert from "node:assert/strict";
import { test } from "node:test";
import { keyboardInset } from "../src/lib/client/viewport.ts";

test("the sheet sits above the keyboard", () => {
  assert.deepEqual(keyboardInset(667, 667, 0), { top: 0, bottom: 0 });
  assert.deepEqual(keyboardInset(667, 367, 0), { top: 0, bottom: 300 });
  assert.deepEqual(keyboardInset(667, 367, 120.4), { top: 120, bottom: 180 });
});

test("a zoomed or bouncing viewport never gives a negative inset", () => {
  assert.deepEqual(keyboardInset(667, 700, -10), { top: 0, bottom: 0 });
});
