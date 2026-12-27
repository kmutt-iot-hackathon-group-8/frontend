import assert from "node:assert/strict";
import { test } from "node:test";
import { nfcProblem } from "../src/lib/nfc.ts";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1";
const ANDROID = "Mozilla/5.0 (Android 16; Mobile; rv:145.0) Gecko/145.0 Firefox/145.0";

test("an iPhone is sent to the box, never to another browser", () => {
  const text = nfcProblem("missing", IPHONE);
  assert.match(text, /iPhone/);
  assert.match(text, /box/);
  assert.doesNotMatch(text, /Chrome/);
});

test("an Android phone in another browser is sent to Chrome", () => {
  assert.match(nfcProblem("missing", ANDROID), /Chrome/);
});

test("each way card reading fails says what to do about it", () => {
  assert.match(nfcProblem("NotAllowedError", ANDROID), /[Aa]llow/);
  assert.match(nfcProblem("NotReadableError", ANDROID), /Turn on NFC/);
  assert.match(nfcProblem("NotSupportedError", ANDROID), /doesn't have NFC.*box/);
  assert.match(nfcProblem("AbortError", ANDROID), /try again/);
});
