import assert from "node:assert/strict";
import { test } from "node:test";
import { layout } from "../src/lib/client/layout.ts";

const base = { railOpen: false, pinned: false, hasRight: true, talking: false, asked: null };
const at = (width, over = {}) => layout({ ...base, width, ...over });
const WIDTHS = [1024, 1280, 1366, 1440, 1920];

test("the two side blocks are always the same width, a quarter between 256 and 380", () => {
  assert.deepEqual(WIDTHS.map((width) => at(width).listWidth), [256, 320, 342, 360, 380]);
  for (const width of WIDTHS) assert.equal(at(width, { asked: "right" }).rightWidth, at(width).listWidth, `${width}`);
});

test("a record opens beside its list and the right side waits to be asked when both do not fit", () => {
  for (const width of [1024, 1280, 1366]) {
    const found = at(width);
    assert.deepEqual([found.list, found.right], [true, "off"], `${width}`);
  }
});

test("opening the right side puts the list away and keeps the centre at 600 or more", () => {
  for (const width of [1024, 1280, 1366]) {
    const found = at(width, { asked: "right" });
    assert.deepEqual([found.list, found.right], [false, "column"], `${width}`);
    assert.ok(found.centre >= 600, `${width} ${found.centre}`);
  }
});

test("wide screens show the three at once", () => {
  for (const width of [1440, 1920]) {
    const found = at(width);
    assert.deepEqual([found.list, found.right], [true, "column"], `${width}`);
    assert.ok(found.centre >= 600);
  }
});

test("a pinned list stays with both sides at 256, and the right goes on top when it does not fit", () => {
  const found = at(1280, { pinned: true, asked: "right" });
  assert.deepEqual([found.list, found.right, found.listWidth, found.rightWidth], [true, "column", 256, 256]);
  const narrow = at(1024, { pinned: true, asked: "right" });
  assert.deepEqual([narrow.list, narrow.right, narrow.listWidth], [true, "overlay", 256]);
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

test("the menu opens at every width the person asks for", () => {
  for (const width of WIDTHS) {
    for (const over of [{}, { asked: "right" }, { pinned: true, asked: "right" }, { talking: true }]) assert.equal(at(width, { ...over, railOpen: true }).railOpen, true, `${width}`);
  }
});

test("opening the menu puts a pinned list away, keeps the right side and gives the list back on closing", () => {
  const pinned = { pinned: true, asked: "right" };
  const closed = at(1280, pinned);
  const opened = at(1280, { ...pinned, railOpen: true });
  assert.deepEqual([closed.list, closed.right], [true, "column"]);
  assert.deepEqual([opened.list, opened.right], [false, "column"]);
  assert.ok(opened.centre >= 600);
  assert.equal(at(1024, { ...pinned, railOpen: true }).right, "overlay");
  assert.equal(at(1280, pinned).list, true);
  assert.deepEqual([at(1280, { pinned: true, railOpen: true }).list, at(1280, { pinned: true, railOpen: true }).right], [false, "column"]);
});

test("the text keeps its air, never passes 896 and the insets add up to the window", () => {
  for (const width of WIDTHS) {
    for (const over of [{}, { asked: "right" }, { pinned: true, asked: "right" }]) {
      const found = at(width, over);
      assert.equal(found.insetLeft + found.centre + found.insetRight, width);
      assert.ok(found.pad >= (found.centre >= 648 ? 48 : 24), `${width} ${found.pad}`);
      assert.ok(found.centre - 2 * found.pad <= 896);
    }
  }
});
