// The check-in box, as an icon next to the ones from lucide.
export default function HostIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <rect x="6.5" y="6.5" width="11" height="7.5" rx="1" />
      <path d="M9.5 17.500a4 4 0 0 1 5 0" />
    </svg>
  );
}
