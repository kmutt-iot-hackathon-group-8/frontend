import type { Attendee } from "./api";
import { formatTime24, toDateText } from "./dates.ts";

const STATUS = { registered: "Registered", present: "Checked in", absent: "Absent" };

function cell(text: string) {
  // A spreadsheet would run text that starts like a formula.
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export function attendeeCsv(attendees: Attendee[]) {
  const rows = attendees.map(({ name, email, status, checkedInAt }) => {
    const at = checkedInAt === null ? null : new Date(checkedInAt);
    return [name, email, STATUS[status], at ? `${toDateText(at)} ${formatTime24(at)}` : ""];
  });
  // Excel only reads Thai names right with this mark at the front.
  return `\uFEFF${[["Name", "Email", "Status", "Checked in at"], ...rows].map((row) => `${row.map(cell).join(",")}\r\n`).join("")}`;
}
