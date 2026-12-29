import { CalendarDays, CalendarPlus, CreditCard, X } from "lucide-react";
import { Fragment, useState, type CSSProperties, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import CalendarWidget from "../components/CalendarWidget";
import DoorDemo from "../components/DoorDemo";
import EventRow from "../components/EventRow";
import Mod from "../components/Mod";
import ShowMore from "../components/ShowMore";
import { ListSkeleton, LoadError, Notice } from "../components/States";
import type { EventInfo, User } from "../lib/api";
import { formatDate, formatWhen, groupEvents, isOnDate } from "../lib/dates";
import { useEvents, useMyEvents, useUser, wasSignedIn } from "../lib/queries";
import { useDialog } from "../lib/useDialog";

// Mod's place at the door: a wall, and a table along the bottom.
function Door({ children }: { children: ReactNode }) {
  return (
    <section className="relative overflow-hidden bg-mint">
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 z-10 h-24 border-t-2 border-line bg-wood sm:h-28" />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">{children}</div>
    </section>
  );
}

function Welcome({ next }: { next: EventInfo | undefined }) {
  return (
    <Door>
      <div className="grid lg:grid-cols-[5fr_6fr] lg:gap-8">
        <div className="pt-8 sm:pt-12 lg:pt-20 lg:pb-36">
          <h1 className="text-4xl leading-[1.1] sm:text-6xl">
            {"One card for every event".split(" ").map((word, index) => (
              <Fragment key={word}>
                <span className="spring-in" style={{ "--i": index } as CSSProperties}>{word}</span>{" "}
              </Fragment>
            ))}
          </h1>
          <p className="spring-in mt-4 max-w-md text-lg sm:text-xl" style={{ "--i": 5 } as CSSProperties}>Sign up with your card once. After that, tap it on the box at the door and you're checked in.</p>
          <div className="spring-in mt-6 w-full" style={{ "--i": 6 } as CSSProperties}>
            <Link to="/register" viewTransition className="btn">Create an account</Link>
          </div>
        </div>
        <DoorDemo event={next?.title ?? ""} />
      </div>
    </Door>
  );
}

function NextEvent({ user, event }: { user: User; event: EventInfo | undefined }) {
  const here = event?.myStatus === "present";
  const hasCard = user.cards.length > 0;
  const { open } = useDialog();
  return (
    <Door>
      <div className="flex min-h-72 items-end justify-between gap-2 sm:min-h-84">
        <div className="min-w-0 flex-1 self-start pt-8 pb-32 sm:pt-12">
          <h1 className="text-3xl leading-tight wrap-anywhere sm:text-5xl">
            {event ? event.status === "ongoing" ? event.title : `Next up: ${event.title}` : `Hi ${user.firstName}, where to next?`}
          </h1>
          {event ? (
            <>
              <p className="mt-3 text-lg sm:text-xl">
                {formatWhen(event)}
                {event.location && <span className="block wrap-anywhere">{event.location}</span>}
              </p>
              <Link to={`/event/${event.id}`} viewTransition className="btn mt-5">Open event</Link>
            </>
          ) : (
            <p className="mt-3 text-lg sm:text-xl">{hasCard ? "Your card is ready. Pick an event below." : "Add your card, and you can check in with a tap."}</p>
          )}
        </div>
        <Mod mood={here ? "happy" : hasCard ? "waiting" : "curious"} className="mt-8 mb-20 -mr-2 w-32 shrink-0 self-end sm:mr-0 sm:mb-24 sm:w-72" />
      </div>
      {/* They lie on the table. */}
      <div className="absolute inset-x-0 bottom-0 z-20 mx-auto grid h-24 max-w-6xl grid-cols-2 items-center gap-3 px-4 sm:flex sm:h-28 sm:px-6">
        <button type="button" onClick={() => open("card")} className={`px-3 sm:px-6 ${hasCard ? "btn-quiet" : "btn"}`}><CreditCard className="size-5 shrink-0" aria-hidden="true" /> Add card</button>
        <button type="button" onClick={() => open("event")} className="btn-quiet px-3 sm:px-6"><CalendarPlus className="size-5 shrink-0" aria-hidden="true" /> Add event</button>
      </div>
    </Door>
  );
}

export default function Home() {
  const [params, setParams] = useSearchParams();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const search = params.get("q") ?? "";
  const date = params.get("date");
  const { data: user } = useUser();
  const all = useEvents("");
  const found = useEvents(search);
  const mine = useMyEvents("registered", Boolean(user));
  const nextOf = (events: EventInfo[] | undefined) => groupEvents(events ?? []).find((group) => group.name !== "Over")?.events[0];
  const events = found.data?.filter((event) => !date || isOnDate(event, date));
  const narrowed = Boolean(search || date);

  function setDate(next: string | null) {
    setCalendarOpen(false);
    setParams(
      (current) => {
        if (next) current.set("date", next);
        else current.delete("date");
        return current;
      },
      { replace: true, preventScrollReset: true },
    );
  }

  return (
    <main className="flex-1 pb-16">
      <title>ModTap</title>
      {!search && (user === null || (user === undefined && !wasSignedIn()) ? <Welcome next={nextOf(all.data)} /> : user && !mine.isPending ? <NextEvent user={user} event={nextOf(mine.data)} /> : <div className="h-72 bg-mint sm:h-84" />)}
      <div className="mx-auto grid max-w-6xl gap-x-10 px-4 pt-8 sm:px-6 sm:pt-12 lg:grid-cols-[1fr_21rem]">
        <section className="min-w-0">
          <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-3">
            {search ? <h1 className="text-3xl wrap-anywhere">Results for "{search}"</h1> : <h2 className="text-3xl">Events</h2>}
            <button type="button" aria-expanded={calendarOpen} onClick={() => setCalendarOpen(!calendarOpen)} className="btn-quiet ml-auto px-4 lg:hidden">
              <CalendarDays className="size-5" aria-hidden="true" /> Pick a date
            </button>
            {narrowed && (
              <div className="flex w-full flex-wrap items-center gap-3">
                <p role="status" className="text-soft">{events && `${events.length} ${events.length === 1 ? "result" : "results"}`}</p>
                {date && (
                  <button type="button" onClick={() => setDate(null)} className="btn-quiet px-4">
                    {formatDate(date)} <X className="size-4" aria-hidden="true" />
                    <span className="sr-only">, show every date</span>
                  </button>
                )}
                {search && <button type="button" onClick={() => setParams(date ? { date } : {})} className="btn-quiet px-4">Clear search</button>}
              </div>
            )}
          </div>
          <div className={`mb-6 lg:hidden ${calendarOpen ? "" : "hidden"}`}>
            <CalendarWidget selected={date} onSelect={setDate} hasEvent={(day) => all.data?.some((event) => isOnDate(event, day)) ?? false} />
          </div>
          {events ? (
            events.length > 0 ? (
              <div className="space-y-10">
                {groupEvents(events).map((group) => (
                  <section key={group.name}>
                    <h3 className="mb-3 text-xl">{group.name}</h3>
                    <div className="grid gap-4">
                      {group.events.map((event) => <EventRow key={event.id} event={event} to={`/event/${event.id}`} />)}
                    </div>
                  </section>
                ))}
                <ShowMore list={found} />
              </div>
            ) : (
              <Notice mood="asleep">
                <p>{date ? "No events on this date." : search ? "No events match your search." : "There are no events yet."}</p>
              </Notice>
            )
          ) : found.error ? (
            <LoadError error={found.error} onRetry={() => void found.refetch()} />
          ) : (
            <ListSkeleton />
          )}
        </section>
        <aside aria-label="Pick a date" className="hidden lg:block">
          <div className="sticky top-28">
            <h2 className="mb-5 text-xl leading-9">Pick a date</h2>
            <CalendarWidget selected={date} onSelect={setDate} hasEvent={(day) => all.data?.some((event) => isOnDate(event, day)) ?? false} />
          </div>
        </aside>
      </div>
    </main>
  );
}
