import assert from "node:assert/strict";
import { test } from "node:test";
import { HEAD_TAPS, PART_FACES, Rub, shuffled } from "../src/mod/reactions.ts";

test("tapping her head goes through every reaction before one comes back, and never plays the same one twice in a row", () => {
  for (let run = 0; run < 50; run++) {
    const next = shuffled(HEAD_TAPS);
    const played = Array.from({ length: HEAD_TAPS.length * 4 }, () => next()[0]);
    for (let round = 0; round < 4; round++) {
      const part = played.slice(round * HEAD_TAPS.length, (round + 1) * HEAD_TAPS.length);
      assert.equal(new Set(part).size, HEAD_TAPS.length);
    }
    played.slice(1).forEach((mood, index) => assert.notEqual(mood, played[index]));
  }
});

test("a tap on her head never brings a face that belongs to another part or to a head pat", () => {
  const others = new Set<string>(["petted", ...Object.values(PART_FACES).flat(2).map(String)]);
  assert.deepEqual(HEAD_TAPS.map(([mood]) => mood).filter((mood) => others.has(mood)), []);
  assert.ok(HEAD_TAPS.length >= 4);
});

// Feeds places across her head, 30 ms apart, and says whether any of them made it a pat.
const strokes = (rub: Rub, places: number[], pressed: boolean) =>
  places.map((x, index) => rub.move(x, 1000 + index * 30, pressed)).some(Boolean);

test("a mouse that shakes a little while clicking isn't a head pat", () => {
  const rub = new Rub();
  for (let click = 0; click < 10; click++) {
    assert.equal(strokes(rub, [100, 103, 99, 104, 98, 102], false), false);
    rub.press(100);
    assert.equal(strokes(rub, [100, 102, 99, 101], true), false);
  }
});

test("passing over her head isn't a pat", () => {
  assert.equal(strokes(new Rub(), [0, 40, 80, 120, 160, 200], false), false);
});

test("rubbing back and forth is a pat, with or without the button", () => {
  assert.equal(strokes(new Rub(), [100, 120, 140, 120, 100, 80, 100, 120, 140], false), true);
  const rub = new Rub();
  rub.press(100);
  assert.equal(strokes(rub, [100, 115, 130, 145], true), true);
});

test("rubbing starts over after a pause", () => {
  const rub = new Rub();
  strokes(rub, [100, 140, 100], false);
  assert.equal(rub.move(140, 5000, false), false);
});
