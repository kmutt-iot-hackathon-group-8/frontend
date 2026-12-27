import assert from "node:assert/strict";
import { test } from "node:test";
import { attendeeCsv } from "../src/lib/csv.ts";
import { copiedTimes } from "../src/lib/dates.ts";

const person = { id: 1, name: "Mali Suk", email: "mali@example.com", status: "present" as const, checkedInAt: new Date(2026, 11, 27, 18, 3).toISOString() };

test("the list opens in a spreadsheet with a row per person, and the time they checked in", () => {
  const nok = { ...person, id: 2, name: "Nok", email: "nok@example.com", status: "registered" as const, checkedInAt: null };
  assert.equal(attendeeCsv([person, nok]), '\uFEFFName,Email,Status,Checked in at\r\nMali Suk,mali@example.com,Checked in,2026-12-27 18:03\r\nNok,nok@example.com,Registered,\r\n');
});

test("a name can't break the rows or run as a formula", () => {
  const csv = (name: string) => attendeeCsv([{ ...person, name }]).split("\r\n")[1].replace(/,mali@.*/, "");
  assert.equal(csv('Mali "Mo", Suk'), '"Mali ""Mo"", Suk"');
  assert.equal(csv("two\nlines"), '"two\nlines"');
  for (const start of ["=", "+", "-", "@"]) assert.equal(csv(`${start}SUM(A1)`), `'${start}SUM(A1)`);
});

test("a copied event starts at the same time on the next day that's still ahead, and lasts as long", () => {
  const event = { startDate: "2026-11-01", startTime: "18:00", endDate: "2026-11-02", endTime: "01:30" };
  assert.deepEqual(copiedTimes(event, new Date(2026, 11, 27, 12, 0)), { startDate: "2026-12-27", startTime: "18:00", endDate: "2026-12-28", endTime: "01:30" });
  assert.deepEqual(copiedTimes(event, new Date(2026, 11, 31, 19, 0)), { startDate: "2027-01-01", startTime: "18:00", endDate: "2027-01-02", endTime: "01:30" });
});
