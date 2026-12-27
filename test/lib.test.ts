import assert from "node:assert/strict";
import { test } from "node:test";
import { formatDate, formatDateRange, formatTime, formatWhen, groupEvents, isOnDate, moveEnd, newEventTimes, toDateText } from "../src/lib/dates.ts";
import { boxCode, loginProblem, safeNext, withoutProblem } from "../src/lib/paths.ts";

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

test("a new event starts now and lasts three hours", () => {
  assert.deepEqual(newEventTimes(new Date(2026, 11, 27, 14, 5)), { startDate: "2026-12-27", startTime: "14:05", endDate: "2026-12-27", endTime: "17:05" });
});

test("a new event made late in the evening ends the next day", () => {
  assert.deepEqual(newEventTimes(new Date(2026, 11, 31, 22, 30)), { startDate: "2026-12-31", startTime: "22:30", endDate: "2027-01-01", endTime: "01:30" });
});

test("moving the start moves the end along, so the event stays as long as it was", () => {
  const start = { date: "2026-12-27", time: "14:00" };
  const end = { date: "2026-12-27", time: "17:00" };
  assert.deepEqual(moveEnd(start, { date: "2027-01-03", time: "14:00" }, end), { date: "2027-01-03", time: "17:00" });
  assert.deepEqual(moveEnd(start, { date: "2026-12-27", time: "22:15" }, end), { date: "2026-12-28", time: "01:15" });
  assert.deepEqual(moveEnd(start, { date: "2026-12-26", time: "09:00" }, { date: "2026-12-29", time: "18:00" }), { date: "2026-12-28", time: "13:00" });
});

test("a start or end that isn't filled in yet moves nothing", () => {
  const start = { date: "2026-12-27", time: "14:00" };
  const end = { date: "2026-12-27", time: "17:00" };
  assert.deepEqual(moveEnd(start, { date: "", time: "14:00" }, end), end);
  assert.deepEqual(moveEnd(start, { date: "2026-12-28", time: "14:00" }, { date: "", time: "17:00" }), { date: "", time: "17:00" });
  assert.deepEqual(moveEnd({ date: "", time: "" }, start, end), end);
});

test("typing a year digit by digit doesn't spoil the end", () => {
  let start = { date: "2026-12-27", time: "14:05" };
  let end = { date: "2026-12-27", time: "17:05" };
  for (const date of ["0002-12-27", "0020-12-27", "0202-12-27", "2027-12-27"]) {
    const next = { date, time: "14:05" };
    end = moveEnd(start, next, end);
    start = next;
  }
  assert.deepEqual(end, { date: "2027-12-27", time: "17:05" });
});

test("a login that went wrong says what to do next", () => {
  assert.match(loginProblem("account_not_linked") ?? "", /already has an account/);
  assert.match(loginProblem("account_already_linked_to_different_user") ?? "", /another ModTap account/);
  assert.match(loginProblem("state_mismatch") ?? "", /try again/);
});

test("someone who pressed cancel at Google isn't told off", () => {
  assert.equal(loginProblem("access_denied"), null);
  assert.equal(loginProblem(null), null);
});

test("the link on the box survives a login that went wrong", () => {
  assert.equal(withoutProblem(new URLSearchParams("claim=abc&next=%2Fprofile&error=x&error_description=y")).toString(), "claim=abc&next=%2Fprofile");
});

test("the camera takes the codes a box shows", () => {
  assert.deepEqual(boxCode("https://modtap.oakar.dev/register?claim=AbCdEfGh1234"), { claim: "AbCdEfGh1234" });
  assert.deepEqual(boxCode("http://192.168.1.3:3000/register?claim=AbCdEfGh1234"), { claim: "AbCdEfGh1234" });
  assert.deepEqual(boxCode("https://modtap.oakar.dev/setup/AbCdEfGh1234"), { setup: "AbCdEfGh1234" });
});

test("the camera turns down every other code", () => {
  const others = ["", "hello", "WIFI:T:WPA;S:ModTap;P:12345678;;", "http://192.168.4.1", "https://modtap.oakar.dev/", "https://modtap.oakar.dev/register", "https://modtap.oakar.dev/register?claim=",
    "https://modtap.oakar.dev/register?claim=../../me", "https://modtap.oakar.dev/setup/", "https://modtap.oakar.dev/setup/a/b", "https://modtap.oakar.dev/event/1?claim=AbCdEfGh1234", "javascript:alert(1)"];
  for (const text of others) assert.equal(boxCode(text), null, text);
});
