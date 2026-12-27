import { ChevronDown } from "lucide-react";
import type { AttendeeStatus } from "../lib/api";

const names: Record<AttendeeStatus | "all", string> = { all: "Everyone", present: "Checked in", registered: "Registered", absent: "Absent" };
const colors: Record<AttendeeStatus | "all", string> = { all: "bg-white", present: "bg-mint", registered: "bg-butter", absent: "bg-rose" };

type StatusSelectProps<T extends string> = { label: string; options: readonly T[]; value: T; onChange: (value: T) => void; disabled?: boolean; className?: string };

export default function StatusSelect<T extends AttendeeStatus | "all">({ label, options, value, onChange, disabled, className = "" }: StatusSelectProps<T>) {
  return (
    <span className={`relative block ${className}`}>
      <select
        aria-label={label}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value as T)}
        className={`min-h-12 w-full appearance-none rounded-full border-2 border-line/60 pr-10 pl-4 font-semibold transition-colors hover:border-line ${colors[value]}`}
      >
        {options.map((option) => <option key={option} value={option} className="bg-white">{names[option]}</option>)}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-5 -translate-y-1/2" aria-hidden="true" />
    </span>
  );
}
