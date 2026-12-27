import { useState } from "react";
import { formatDate } from "../lib/dates";

type EventImageProps = { src: string | null; date?: string; className?: string; eager?: boolean };

const grounds = ["bg-mint", "bg-sky", "bg-butter", "bg-rose"];

// The event's picture, or its date when there's no picture or it doesn't load.
export default function EventImage({ src, date, className = "", eager = false }: EventImageProps) {
  const [failed, setFailed] = useState<string | null>(null);
  const day = date ? Number(date.slice(-2)) : 0;
  return (
    <div className={`relative flex shrink-0 flex-col items-center justify-center overflow-hidden ${grounds[day % grounds.length]} ${className}`}>
      {date && (
        <>
          <span className="font-display text-4xl leading-none">{day}</span>
          <span className="font-semibold">{formatDate(date, { month: "short" })}</span>
        </>
      )}
      {src && failed !== src && <img src={src} alt="" loading={eager ? "eager" : "lazy"} onError={() => setFailed(src)} className="absolute inset-0 size-full object-cover" />}
    </div>
  );
}
