import { useState } from "react";
import { formatDate, today, toDateText } from "../lib/dates";

const MONTHS = Array.from({ length: 12 }, (_, month) => new Date(2026, month, 1).toLocaleDateString("en-US", { month: "long" }));
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const selectStyle = "min-h-11 rounded-full bg-transparent px-2 font-display text-lg hover:bg-cream";

type CalendarWidgetProps = { selected: string | null; onSelect: (date: string | null) => void; hasEvent: (date: string) => boolean };

export default function CalendarWidget({ selected, onSelect, hasEvent }: CalendarWidgetProps) {
  const [shown, setShown] = useState(() => {
    const start = selected ? new Date(`${selected}T00:00`) : new Date();
    return { year: start.getFullYear(), month: start.getMonth() };
  });
  const thisYear = new Date().getFullYear();
  const firstWeekday = new Date(shown.year, shown.month, 1).getDay();
  const dayCount = new Date(shown.year, shown.month + 1, 0).getDate();
  const now = today();

  return (
    <div className="panel p-4">
      <div className="mb-2 flex items-center justify-between">
        <select aria-label="Month" value={shown.month} onChange={(event) => setShown({ ...shown, month: Number(event.target.value) })} className={selectStyle}>
          {MONTHS.map((name, month) => (
            <option key={name} value={month}>{name}</option>
          ))}
        </select>
        <select aria-label="Year" value={shown.year} onChange={(event) => setShown({ ...shown, year: Number(event.target.value) })} className={selectStyle}>
          {Array.from({ length: 7 }, (_, index) => thisYear - 2 + index).map((year) => (
            <option key={year} value={year}>{year}</option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-7 justify-items-center text-center">
        {WEEKDAYS.map((name) => (
          <abbr key={name} title={name} className="mb-1 text-sm font-semibold text-soft no-underline">{name[0]}</abbr>
        ))}
        {Array.from({ length: dayCount }, (_, index) => {
          const date = toDateText(new Date(shown.year, shown.month, index + 1));
          const isSelected = date === selected;
          const busy = hasEvent(date);
          return (
            <button
              key={date}
              type="button"
              aria-pressed={isSelected}
              aria-current={date === now ? "date" : undefined}
              aria-label={`${formatDate(date, { month: "long", day: "numeric" })}${busy ? ", has events" : ""}`}
              onClick={() => onSelect(isSelected ? null : date)}
              style={index === 0 ? { gridColumnStart: firstWeekday + 1 } : undefined}
              className={`relative flex h-11 w-full max-w-11 items-center justify-center rounded-full transition-colors ${
                isSelected ? "bg-teal font-bold text-white" : "hover:bg-cream aria-[current=date]:font-bold aria-[current=date]:text-teal"
              }`}
            >
              {index + 1}
              {busy && <span aria-hidden="true" className={`absolute bottom-1 size-1.5 rounded-full ${isSelected ? "bg-white" : "bg-coral-deep"}`} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
