import { Eye, EyeOff, type LucideIcon } from "lucide-react";
import { useId, useState, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";

type Shared = { label: string; name: string; error?: string; hint?: string };
type FieldProps = Shared & { icon?: LucideIcon } & InputHTMLAttributes<HTMLInputElement>;

const labelStyle = "mb-1.5 block font-semibold";
export const inputStyle =
  "block min-h-12 w-full min-w-0 rounded-2xl border-2 border-line/60 bg-white px-4 text-base text-ink transition-colors placeholder:text-soft hover:border-line focus:border-teal focus:outline-3 focus:outline-offset-0 focus:outline-teal/25 aria-invalid:border-danger";
// Phones open their picker from anywhere in the field, and iPhones make it wider than its place unless its own look is off.
// Elsewhere the browser's picker opens from the icon on the right.
const picker =
  "h-12 appearance-none leading-11 max-sm:px-3 [&::-webkit-date-and-time-value]:text-left [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:right-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-12 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0";

function useDescription(error?: string, hint?: string) {
  const id = useId();
  const noteId = `${id}-note`;
  return {
    id,
    aria: { "aria-invalid": error ? true : undefined, "aria-describedby": error || hint ? noteId : undefined },
    note: (error ?? hint) && (
      <p id={noteId} className={`mt-1.5 text-[15px] ${error ? "font-semibold text-danger" : "text-soft"}`}>
        {error ?? hint}
      </p>
    ),
  };
}

export default function Field({ label, error, hint, icon: Icon, type = "text", ...input }: FieldProps) {
  const { id, aria, note } = useDescription(error, hint);
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";
  return (
    <div>
      <label htmlFor={id} className={labelStyle}>{label}</label>
      <div className="relative">
        <input id={id} type={isPassword && visible ? "text" : type} {...aria} {...input} className={`${inputStyle} ${isPassword ? "pr-14" : ""} ${Icon ? picker : ""}`} />
        {Icon && <Icon aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3.5 size-5 -translate-y-1/2 bg-white text-teal max-sm:hidden" />}
        {isPassword && (
          <button
            type="button"
            aria-label={visible ? "Hide password" : "Show password"}
            onClick={() => setVisible(!visible)}
            className="absolute top-0 right-0 flex h-full w-13 items-center justify-center rounded-2xl text-teal"
          >
            {visible ? <EyeOff className="size-5" aria-hidden="true" /> : <Eye className="size-5" aria-hidden="true" />}
          </button>
        )}
      </div>
      {note}
    </div>
  );
}

export function TextArea({ label, error, hint, className = "", ...input }: Shared & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { id, aria, note } = useDescription(error, hint);
  return (
    <div>
      <label htmlFor={id} className={labelStyle}>{label}</label>
      <textarea id={id} {...aria} {...input} className={`${inputStyle} py-3 ${className}`} />
      {note}
    </div>
  );
}

export function FormMessage({ children }: { children: string }) {
  return (
    <p role="alert" className="font-semibold text-danger empty:hidden">
      {children}
    </p>
  );
}
