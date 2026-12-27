import { useMutation } from "@tanstack/react-query";
import { ChevronRight, Plus } from "lucide-react";
import type { ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { PeekingMod, type Mood } from "../components/Mod";
import { Loading, LoadError } from "../components/States";
import { api, ApiError, type BoxState } from "../lib/api";
import { formatWhen } from "../lib/dates";
import { useBoxSetup, useLogout, useUser } from "../lib/queries";

function Step({ title, heading, mood, children }: { title: string; heading: string; mood: Mood; children: ReactNode }) {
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

// Logging out leads to the login page, and from there back to this box.
function SwitchAccount() {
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

export default function BoxSetup() {
  const { token = "" } = useParams();
  const { data: setup, error, refetch } = useBoxSetup(token);
  const pick = useMutation({
    mutationFn: (eventId: number | null) => api.post<BoxState>(`/setups/${encodeURIComponent(token)}`, { eventId }),
    onSuccess: () => undefined,
    onError: () => void refetch(),
  });

  if (pick.data) {
    const { event, name } = pick.data;
    return (
      <Step title="Box ready" heading={event ? `${name} is ready` : `${name} is free again`} mood={event ? "happy" : "sleepy"}>
        <p role="status" className="mt-2 wrap-anywhere">{event ? `Guests can tap their cards for ${event.title}.` : "It won't check anyone in until someone sets it up."}</p>
        <Link to={event ? `/event/${event.id}/attendees` : "/created-events"} className="btn mt-6">{event ? "See who checks in" : "Events you host"}</Link>
      </Step>
    );
  }
  if (error instanceof ApiError && error.status < 500 && error.status > 0) {
    return (
      <Step title="Set up a box" heading="Can't set up this box" mood="sorry">
        <p role="alert" className="mt-2 wrap-anywhere">{error.message}</p>
        {error.status !== 410 && <SwitchAccount />}
      </Step>
    );
  }
  if (!setup) return error ? <LoadError error={error} onRetry={() => void refetch()} /> : <Loading label="Finding the box" />;

  return (
    <Step title="Set up a box" heading={`Set up ${setup.box.name}`} mood="curious">
      <p className="mt-2">{setup.events.length > 0 ? "Which event is it for?" : "You have no events yet. Make one and it shows up here."}</p>
      <p role="alert" className="mt-3 font-semibold text-danger empty:hidden">{pick.error?.message}</p>
      <ul className="mt-6 space-y-3 empty:hidden">
        {setup.events.map((event) => (
          <li key={event.id}>
            <button
              type="button"
              disabled={pick.isPending}
              onClick={() => pick.mutate(event.id)}
              className="flex min-h-20 w-full items-center gap-3 rounded-2xl border-2 border-line bg-cream py-3 pr-3 pl-5 text-left transition-[background-color,scale] duration-150 hover:bg-mint active:scale-98 disabled:opacity-60"
            >
              <span className="min-w-0 flex-1">
                <span className="block font-display leading-snug wrap-anywhere">{event.title}</span>
                <span className="block text-base">{formatWhen(event)}</span>
              </span>
              {setup.current === event.id && <span className="shrink-0 text-base font-semibold text-teal">In use</span>}
              <ChevronRight className="size-6 shrink-0 text-teal" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-col items-center gap-3">
        <Link to={`/add-event?setup=${encodeURIComponent(token)}`} className={setup.events.length > 0 ? "btn-quiet" : "btn"}>
          <Plus className="size-5" aria-hidden="true" /> Make a new event
        </Link>
        {setup.current !== null && (
          <button type="button" disabled={pick.isPending} onClick={() => pick.mutate(null)} className="min-h-11 font-semibold text-danger underline underline-offset-3 disabled:opacity-60">Stop using this box</button>
        )}
      </div>
      <SwitchAccount />
    </Step>
  );
}
