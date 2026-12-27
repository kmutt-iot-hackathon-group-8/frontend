// Event dates are plain text ("2026-02-01", "09:00") so they read the same in every timezone.

export function toDateText(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export const today = () => toDateText(new Date());

export const formatTime24 = (date: Date) => `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;

export function newEventTimes(from = new Date()) {
  const end = new Date(from.getTime() + 3 * 3_600_000);
  return { startDate: toDateText(from), startTime: formatTime24(from), endDate: toDateText(end), endTime: formatTime24(end) };
}

type Moment = { date: string; time: string };

// The new end after the start moved, so the event stays as long as it was.
export function moveEnd(before: Moment, after: Moment, end: Moment): Moment {
  const [from, to, old] = [before, after, end].map(({ date, time }) => Date.parse(`${date}T${time}Z`));
  if ([from, to, old].some(Number.isNaN)) return end;
  const [date, time] = new Date(old + to - from).toISOString().split("T");
  return { date, time: time.slice(0, 5) };
}

type Times = Pick<Schedule, "startDate" | "startTime" | "endDate" | "endTime">;

// For a copy of an event: the same time of day, on the first day where that's still ahead.
export function copiedTimes({ startDate, startTime, endDate, endTime }: Times, from = new Date()): Times {
  const day = new Date(from);
  if (formatTime24(from) >= startTime) day.setDate(day.getDate() + 1);
  const start = { date: toDateText(day), time: startTime };
  const end = moveEnd({ date: startDate, time: startTime }, start, { date: endDate, time: endTime });
  return { startDate: start.date, startTime, endDate: end.date, endTime: end.time };
}

export const formatMoment = (moment: string) => {
  const at = new Date(moment);
  const time = formatTime(formatTime24(at));
  return toDateText(at) === today() ? time : `${formatDate(toDateText(at), { month: "short", day: "numeric" })}, ${time}`;
};

export function formatDate(date: string, options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" }) {
  return new Date(`${date}T00:00`).toLocaleDateString("en-US", options);
}

export function formatDateRange(start: string, end: string, options?: Intl.DateTimeFormatOptions) {
  return start === end ? formatDate(start, options) : `${formatDate(start, options)} - ${formatDate(end, options)}`;
}

export function formatTime(time: string) {
  const [hours, minutes] = time.split(":");
  const hour = Number(hours);
  return `${hour % 12 || 12}:${minutes} ${hour < 12 ? "AM" : "PM"}`;
}

export const isOnDate = (event: { startDate: string; endDate: string }, date: string) =>
  event.startDate <= date && date <= event.endDate;

type Schedule = { status: string; startDate: string; endDate: string; startTime: string; endTime: string };

export function formatWhen(event: Schedule, date = today()) {
  const day = (text: string) =>
    formatDate(text, { weekday: "short", month: "short", day: "numeric", year: text.slice(0, 4) === date.slice(0, 4) ? undefined : "numeric" });
  if (event.status !== "ongoing") return `${day(event.startDate)}, ${formatTime(event.startTime)}`;
  return `On now, until ${event.endDate === date ? "" : `${day(event.endDate)}, `}${formatTime(event.endTime)}`;
}

export function groupEvents<T extends { status: string; startDate: string; startTime: string }>(events: T[]) {
  const start = (event: T) => `${event.startDate} ${event.startTime}`;
  const soonest = (a: T, b: T) => start(a).localeCompare(start(b));
  return [
    { name: "On now", events: events.filter((event) => event.status === "ongoing").sort(soonest) },
    { name: "Coming up", events: events.filter((event) => event.status === "upcoming").sort(soonest) },
    { name: "Over", events: events.filter((event) => event.status === "ended").sort(soonest).reverse() },
  ].filter((group) => group.events.length > 0);
}
