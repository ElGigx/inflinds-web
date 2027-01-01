import assert from "node:assert/strict";
import { test } from "node:test";
import { brandReview } from "./dev/brand-review.mjs";

const sample = (colors, logo = "https://example.test/logo.png") => ({ data: { name: "Sample", colors, logo: { url: logo } } });

test("a readable brand with a logo raises nothing", () => {
  const review = brandReview(sample({ brand: "#7a1f5c", ink: "#1a1815", paper: "#faf7f2" }));
  assert.deepEqual(review.problems, []);
  assert.deepEqual(review.notes, []);
  assert.ok(review.contrast.ink >= 7);
  assert.ok(review.contrast.action >= 4.5);
});

test("a pale brand color is reported as adjusted", () => {
  const review = brandReview(sample({ brand: "#f2d21b", paper: "#faf7f2" }));
  assert.ok(review.notes.some((note) => note.includes("not readable as text")));
  assert.ok(review.notes.some((note) => note.includes("barely separates")));
  assert.ok(review.contrast.brandText >= 4.5);
});

test("a missing logo or color is a problem", () => {
  assert.equal(brandReview(sample({ brand: "#7a1f5c" }, null)).problems.length, 1);
  assert.equal(brandReview({}).problems.length, 2);
});
