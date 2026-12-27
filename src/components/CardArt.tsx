type CardArtProps = { name?: string; note?: string; className?: string };

// The card people tap, drawn like the one Mod holds.
export default function CardArt({ name, note, className = "" }: CardArtProps) {
  return (
    <span className={`@container relative flex aspect-[1.6] flex-col justify-between overflow-hidden rounded-[8%/12.8%] border-2 border-line bg-white p-[8%] text-left text-ink ${className}`}>
      <span aria-hidden="true" className="flex items-start justify-between">
        <span className="h-[14cqw] w-[20cqw] rounded-[2cqw] bg-[#a9e2d4]" />
        <svg viewBox="0 0 20 24" fill="none" stroke="#6dbdb1" strokeWidth="3" strokeLinecap="round" className="w-[12cqw]">
          <path d="M4 6c4 3.5 4 8.5 0 12M11 2c7 6 7 14 0 20" />
        </svg>
      </span>
      <span className="min-w-0">
        {name && <span className="block truncate font-display text-[max(0.9rem,9cqw)] leading-tight">{name}</span>}
        {note && <span className="block truncate text-[max(0.8125rem,6cqw)] text-soft">{note}</span>}
      </span>
    </span>
  );
}
