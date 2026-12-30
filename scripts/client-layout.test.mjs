import assert from "node:assert/strict";
import { test } from "node:test";
import { layout } from "../src/lib/client/layout.ts";

const base = { railOpen: false, pinned: false, hasRight: true, talking: false, asked: null };
const at = (width, over = {}) => layout({ ...base, width, ...over });

test("a record opens beside its list and the right side waits to be asked when both do not fit", () => {
  for (const width of [1024, 1280, 1366]) {
    const found = at(width);
    assert.equal(found.list, true, `${width}`);
    assert.equal(found.right, "off", `${width}`);
  }
});

test("opening the right side puts the list away and keeps the centre at 640 or more", () => {
  for (const width of [1024, 1280, 1366]) {
    const found = at(width, { asked: "right" });
    assert.equal(found.list, false, `${width}`);
    assert.equal(found.right, "column", `${width}`);
    assert.ok(found.centre >= 640, `${width} ${found.centre}`);
  }
});

test("wide screens show the three at once", () => {
  for (const width of [1440, 1920]) {
    const found = at(width);
    assert.deepEqual([found.list, found.right], [true, "column"], `${width}`);
    assert.ok(found.centre >= 640 && found.centre <= 896);
    assert.ok(found.centre > found.rightWidth && found.centre > found.listWidth);
  }
});

test("a pinned list stays; at 1280 it is 240 and 300 with the centre at 600 or more", () => {
  const found = at(1280, { pinned: true, asked: "right" });
  assert.deepEqual([found.list, found.right, found.listWidth, found.rightWidth], [true, "column", 240, 300]);
  assert.ok(found.centre >= 600);
  const narrow = at(1024, { pinned: true, asked: "right" });
  assert.deepEqual([narrow.list, narrow.right], [true, "overlay"]);
});

test("asking for the list closes the right side only when they take turns", () => {
  assert.deepEqual([at(1280, { asked: "list" }).list, at(1280, { asked: "list" }).right], [true, "off"]);
  assert.equal(at(1920, { asked: "list" }).right, "column");
  assert.equal(at(1920, { asked: "closed" }).right, "off");
});

test("talking takes the right side by itself", () => {
  const found = at(1280, { talking: true });
  assert.deepEqual([found.list, found.right], [false, "column"]);
});

test("an open rail is kept while it fits and gives way otherwise", () => {
  assert.equal(at(1920, { railOpen: true }).railOpen, true);
  assert.equal(at(1280, { railOpen: true, pinned: true, asked: "right" }).railOpen, false);
  assert.equal(at(1024, { railOpen: true, asked: "right" }).railOpen, false);
});

test("the centre insets add up to the window", () => {
  for (const width of [1024, 1280, 1366, 1440, 1920]) {
    for (const over of [{}, { asked: "right" }, { pinned: true, asked: "right" }]) {
      const found = at(width, over);
      assert.equal(found.insetLeft + found.centre + found.insetRight, width);
    }
  }
});
