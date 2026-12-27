import type { ReactNode } from "react";
import Mod, { type Mood } from "./Mod";

export function Loading({ label = "Loading" }: { label?: string }) {
  return (
    <p role="status" className="flex min-h-60 flex-1 items-center justify-center text-lg text-soft">
      {label}...
    </p>
  );
}

export function ListSkeleton() {
  return (
    <div role="status" className="grid gap-4">
      <span className="sr-only">Loading events</span>
      {[0, 1, 2].map((key) => <div key={key} className="h-32 animate-pulse rounded-3xl bg-cream sm:h-36" />)}
    </div>
  );
}

// Mod with a message, wherever there's nothing else to show.
export function Notice({ mood, children, role }: { mood: Mood; children: ReactNode; role?: "alert" | "status" }) {
  return (
    <div role={role} className="flex flex-col items-center gap-4 px-4 py-8 text-center text-lg">
      <Mod mood={mood} standing className="w-44" />
      {children}
    </div>
  );
}

export function LoadError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <Notice mood="sorry" role="alert">
      <p>{error.message}</p>
      <button type="button" onClick={onRetry} className="btn">Try again</button>
    </Notice>
  );
}
