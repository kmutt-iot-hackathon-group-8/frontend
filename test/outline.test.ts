import assert from "node:assert/strict";
import { test } from "node:test";
import { outline } from "../src/mod/outline.js";

const close = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 0.05, `${actual} is not ${expected}`);
const at = (d: string, distance: number) => outline(d).at(distance);

test("straight parts are measured and walked", () => {
  close(outline("M0 0L30 40V100").length, 110);
  close(at("M0 0L30 40V100", 25).x, 15);
  close(at("M0 0L30 40V100", 25).y, 20);
  close(at("M0 0L30 40V100", 60).y, 50);
});

test("a curve is as long as the curve, not as its ends are apart", () => {
  // A quarter circle of radius 100, as a curve.
  const quarter = "M100 0C100 55.2285 55.2285 100 0 100";
  close(outline(quarter).length, 157.1);
  const middle = at(quarter, outline(quarter).length / 2);
  close(middle.x, 70.71);
  close(middle.y, 70.71);
});

test("numbers can run together, and one C can carry several curves", () => {
  const d = "M0 0C0-10 10-10 10 0 10 10 20 10 20 0";
  close(at(d, 0).x, 0);
  close(at(d, outline(d).length).x, 20);
  close(at(d, outline(d).length / 2).x, 10);
});

test("a gap between two strokes adds no length", () => {
  close(outline("M0 0L10 0M50 0L60 0").length, 20);
  close(at("M0 0L10 0M50 0L60 0", 15).x, 55);
});
