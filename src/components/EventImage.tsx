import { useState, type CSSProperties } from "react";
import { formatDate } from "../lib/dates";
import { sized, widths } from "../lib/pictures";

type EventImageProps = { src: string | null; date?: string; className?: string; eager?: boolean; fits?: boolean; crop?: boolean; style?: CSSProperties; sizes?: string };

const grounds = ["bg-mint", "bg-sky", "bg-butter", "bg-rose"];

// With crop the picture fills the frame from its middle. Without it the whole picture shows, with a blurred copy around it.
// Shows the date when there's no picture or it doesn't load.
export default function EventImage({ src, date, className = "", eager = false, fits = false, crop = false, style, sizes = "(min-width: 640px) 18rem, 100vw" }: EventImageProps) {
  const [failed, setFailed] = useState<string | null>(null);
  const loading = eager ? "eager" : "lazy";
  const day = date ? Number(date.slice(-2)) : 0;
  return (
    <div style={style} className={`relative flex shrink-0 flex-col items-center justify-center overflow-hidden ${grounds[day % grounds.length]} ${className}`}>
      {date && (
        <>
          <span className="font-display text-4xl leading-none">{day}</span>
          <span className="font-semibold">{formatDate(date, { month: "short" })}</span>
        </>
      )}
      {src && failed !== src && (
        <>
          {!fits && !crop && <img src={sized(src, 96)} alt="" loading={loading} decoding="async" className="absolute inset-0 size-full scale-125 object-cover opacity-60 blur-xl" />}
          <img src={sized(src, 800)} srcSet={widths(src)} sizes={sizes} alt="" loading={loading} decoding="async" onError={() => setFailed(src)} className={`absolute inset-0 size-full ${crop ? "object-cover" : "object-contain"}`} />
        </>
      )}
    </div>
  );
}
