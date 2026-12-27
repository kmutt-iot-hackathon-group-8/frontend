import assert from "node:assert/strict";
import { test } from "node:test";
import { hideNumber } from "../src/lib/cards.ts";
import { withDialog, withoutDialog } from "../src/lib/dialogs.ts";

test("a card's number shows only its last two characters", () => {
  assert.equal(hideNumber("66:CD:41:06"), "•• •• •• 06");
  assert.equal(hideNumber("04:A1:B2:C3:D4:E5:F6"), "•• •• •• •• •• •• F6");
});

test("opening a dialog keeps the search and date that are on the page, and closing it leaves only those", () => {
  const open = withDialog("?q=open+day&date=2026-12-27", "box", { event: "5" });
  assert.equal(open, "?q=open+day&date=2026-12-27&open=box&event=5");
  assert.equal(withoutDialog(open), "?q=open+day&date=2026-12-27");
  assert.equal(withoutDialog("?open=card"), "");
});

test("going from one dialog to the next leaves nothing of the first behind", () => {
  assert.equal(withDialog("?open=box&event=5", "linked", { setup: "abc" }), "?open=linked&setup=abc");
});
