import assert from "node:assert/strict";
import { test } from "node:test";
import { mod, moods } from "../src/mod/drawing.js";

// Every element of her is painted again on each frame, so a phone pays for each one.
test("every face is drawn with few enough pieces for a phone", () => {
  for (const mood of Object.keys(moods) as (keyof typeof moods)[]) {
    const pieces = mod(mood).match(/<path/g)?.length ?? 0;
    assert.ok(pieces < 500, `${mood} has ${pieces}`);
  }
});

test("pen lines still thin out towards their ends", () => {
  const widths = new Set(mod("waiting").match(/stroke-width="[\d.]+"/g));
  assert.ok(widths.size > 10, `only ${widths.size} widths`);
});

test("a bent pen line is a line, not a filled shape", () => {
  for (const [group] of mod("waiting").matchAll(/<g [^>]*stroke-linejoin="round"[^>]*>(?=<path d="M)/g)) assert.match(group, /fill="none"/);
  assert.match(mod("waiting"), /<g [^>]*fill="none"[^>]*stroke-linejoin="round"/);
});
