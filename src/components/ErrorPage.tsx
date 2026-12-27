import type { ReactNode } from "react";
import { Link, useRouteError } from "react-router-dom";
import Mod, { type Mood } from "./Mod";

function Message({ title, mood, children }: { title: string; mood: Mood; children: ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center px-6 py-12 text-center">
      <title>{`${title} | ModTap`}</title>
      <Mod mood={mood} standing className="w-56" />
      <h1 className="mt-6 mb-3 text-3xl leading-tight sm:text-4xl">{title}</h1>
      <div className="space-y-8 text-lg text-soft">{children}</div>
    </main>
  );
}

export function NotFound() {
  return (
    <Message title="This page doesn't exist" mood="dizzy">
      <p>The link may be old, or the event was deleted.</p>
      <Link to="/" className="btn">See all events</Link>
    </Message>
  );
}

export function CrashPage() {
  const error = useRouteError();
  console.error(error);
  return (
    <Message title="Something broke on this page" mood="crying">
      <p>Reload to try again.</p>
      <button type="button" onClick={() => window.location.reload()} className="btn">Reload</button>
    </Message>
  );
}
