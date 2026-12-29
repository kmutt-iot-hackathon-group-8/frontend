import type { ReactNode } from "react";
import { useLogout, useUser } from "../lib/queries";
import { PeekingMod, type Mood } from "./Mod";

// A page with one thing to decide, opened by a box's code or a card's link.
export function Step({ title, heading, mood, children }: { title: string; heading: string; mood: Mood; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 pt-6 pb-16">
      <title>{`${title} | ModTap`}</title>
      <PeekingMod mood={mood} pose="wave" />
      <div className="rounded-3xl border-2 border-line bg-white p-6 text-center text-lg sm:p-8">
        <h1 className="text-3xl leading-tight wrap-anywhere">{heading}</h1>
        {children}
      </div>
    </main>
  );
}

// Logging out keeps the page, so the next account lands on it again.
export function SwitchAccount() {
  const { data: user } = useUser();
  const logout = useLogout({ stay: true });
  if (!user) return null;
  return (
    <p className="mt-6 text-base wrap-anywhere text-soft">
      You're logged in as {user.email}.{" "}
      <button type="button" disabled={logout.isPending} onClick={() => logout.mutate()} className="link min-h-11">Use another account</button>
    </p>
  );
}
