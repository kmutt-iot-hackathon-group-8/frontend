import assert from "node:assert/strict";
import { test } from "node:test";
import { sized } from "../src/lib/pictures.ts";

test("an uploaded picture is asked for at the size it's shown", () => {
  assert.equal(sized("/api/images/abc", 360), "/api/images/abc?w=360");
});

test("a picture from somewhere else is left alone", () => {
  assert.equal(sized("https://example.test/a.png", 360), "https://example.test/a.png");
  assert.equal(sized("/share.png", 360), "/share.png");
});
