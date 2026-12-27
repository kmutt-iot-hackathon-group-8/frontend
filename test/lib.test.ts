import assert from "node:assert/strict";
import { test } from "node:test";
import { formatDate, formatDateRange, formatTime, formatWhen, groupEvents, isOnDate, toDateText } from "../src/lib/dates.ts";
import { safeNext } from "../src/lib/paths.ts";

test("a date reads the same just after midnight", () => {
  assert.equal(toDateText(new Date(2026, 1, 1, 0, 5)), "2026-02-01");
  assert.equal(formatDate("2026-02-01"), "Feb 1, 2026");
});

test("a one-day event shows one date", () => {
  assert.equal(formatDateRange("2026-02-01", "2026-02-01"), "Feb 1, 2026");
  assert.equal(formatDateRange("2026-02-01", "2026-02-03"), "Feb 1, 2026 - Feb 3, 2026");
});

test("times around midnight and noon", () => {
  assert.deepEqual(["00:05", "09:00", "12:30", "23:59"].map(formatTime), ["12:05 AM", "9:00 AM", "12:30 PM", "11:59 PM"]);
});

test("a multi-day event is on every one of its days", () => {
  const event = { startDate: "2026-02-01", endDate: "2026-02-03" };
  assert.deepEqual(["2026-01-31", "2026-02-01", "2026-02-02", "2026-02-03", "2026-02-04"].map((d) => isOnDate(event, d)), [false, true, true, true, false]);
});

test("login only sends you to pages on this site", () => {
  assert.equal(safeNext("/event/3"), "/event/3");
  for (const bad of [null, "", "https://evil.example", "//evil.example", "/\\evil.example", "event/3"]) assert.equal(safeNext(bad), "/");
});

test("an event in a list says when it ends if it's on, or when it starts", () => {
  const event = { startDate: "2026-02-01", endDate: "2026-02-03", startTime: "09:00", endTime: "17:00" };
  assert.equal(formatWhen({ ...event, status: "upcoming" }, "2026-01-20"), "Sun, Feb 1, 9:00 AM");
  assert.equal(formatWhen({ ...event, status: "ongoing" }, "2026-02-02"), "On now, until Tue, Feb 3, 5:00 PM");
  assert.equal(formatWhen({ ...event, status: "ongoing" }, "2026-02-03"), "On now, until 5:00 PM");
});

test("an event in another year shows the year", () => {
  const event = { status: "upcoming", startDate: "2027-01-08", endDate: "2027-01-09", startTime: "09:00", endTime: "17:00" };
  assert.equal(formatWhen(event, "2026-12-27"), "Fri, Jan 8, 2027, 9:00 AM");
  assert.equal(formatWhen(event, "2027-01-02"), "Fri, Jan 8, 9:00 AM");
});

test("the list goes from what's on now to what's over, the latest of those first", () => {
  const event = (id: number, status: string, startDate: string) => ({ id, status, startDate, startTime: "09:00" });
  const events = [event(1, "ended", "2026-11-01"), event(2, "upcoming", "2027-02-01"), event(3, "ended", "2026-12-01"), event(4, "ongoing", "2026-12-27"), event(5, "upcoming", "2027-01-08")];
  assert.deepEqual(
    groupEvents(events).map((group) => [group.name, group.events.map(({ id }) => id)]),
    [["On now", [4]], ["Coming up", [5, 2]], ["Over", [3, 1]]],
  );
  assert.deepEqual(groupEvents([]), []);
});
