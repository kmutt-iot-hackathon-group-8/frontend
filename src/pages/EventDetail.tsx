import { useMutation } from "@tanstack/react-query";
import { CalendarDays, CalendarPlus, Clock, MapPin, Share, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import BackLink from "../components/BackLink";
import { NotFound } from "../components/ErrorPage";
import EventImage from "../components/EventImage";
import HostIcon from "../components/HostIcon";
import { PeekingMod, type Mood } from "../components/Mod";
import { Loading, LoadError } from "../components/States";
import { api, ApiError, type EventInfo } from "../lib/api";
import { formatDate, formatDateRange, formatTime } from "../lib/dates";
import { hasCamera } from "../lib/device";
import { shareEvent } from "../lib/shareEvent";
import { queryClient, useEvent, useUser } from "../lib/queries";
import { useDialog } from "../lib/useDialog";

const fullDate = { weekday: "short", month: "short", day: "numeric", year: "numeric" } as const;

function Fact({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <p className="flex gap-3">
      <Icon className="mt-1 size-5 shrink-0 text-line" aria-hidden="true" />
      <span className="min-w-0 wrap-anywhere">{children}</span>
    </p>
  );
}

function Contact({ value }: { value: string }) {
  const href = /^\S+@\S+\.\S+$/.test(value) ? `mailto:${value}` : /^\+?[\d\s()-]{8,}$/.test(value) ? `tel:${value.replace(/[^\d+]/g, "")}` : null;
  return href ? <a href={href} className="link">{value}</a> : <>{value}</>;
}

type Panel = { mood: Mood; color: string; heading: string; detail?: string; action?: ReactNode };

function usePanel(event: EventInfo): Panel {
  const { open } = useDialog();
  const { data: user } = useUser();
  const navigate = useNavigate();
  const register = useMutation({
    mutationFn: () => api.post(`/events/${event.id}/registration`),
    onSuccess: () => queryClient.invalidateQueries(),
    onError: (error) => {
      if (error instanceof ApiError && error.status === 401) void navigate(`/login?next=/event/${event.id}`);
      else toast.error(error.message);
      void queryClient.invalidateQueries();
    },
  });
  const cancel = useMutation({
    mutationFn: () => api.delete(`/events/${event.id}/registration`),
    onSuccess: () => {
      void queryClient.invalidateQueries();
      toast.success("Registration cancelled", { action: { label: "Undo", onClick: () => register.mutate() } });
    },
  });
  const cancelLink = event.myStatus === "registered" && (
    <button type="button" disabled={cancel.isPending} onClick={() => cancel.mutate()} className="link min-h-11">{cancel.isPending ? "Cancelling..." : "Can't make it? Cancel"}</button>
  );
  const count = event.places !== null ? `${event.attendeeCount} of ${event.places} places taken` : `${event.attendeeCount} ${event.attendeeCount === 1 ? "person" : "people"} on the list`;
  if (event.isOwner) {
    return { mood: event.status === "ended" ? "sleepy" : "smug", color: "bg-coral", heading: "This is your event", detail: count, action: (
      <div className="space-y-3">
        <Link to={`/event/${event.id}/attendees`} className="btn w-full">See attendees</Link>
        {event.status !== "ended" && <button type="button" onClick={() => open("box", { event: String(event.id) })} className="btn-quiet w-full"><HostIcon className="size-5" /> Connect a box</button>}
      </div>
    ) };
  }
  if (event.myStatus === "present") return { mood: "happy", color: "bg-mint", heading: "You're checked in", detail: "Enjoy the event." };
  if (event.status === "ended") return { mood: "asleep", color: "bg-dusk", heading: "This event is over" };
  if (event.myStatus === "absent") return { mood: "sorry", color: "bg-rose", heading: "You're marked absent", detail: "Ask the organiser if that's wrong." };
  if (event.myStatus === "registered") {
    const byPhone = hasCamera && <button type="button" onClick={() => open("scan")} className="link min-h-11">No card with you? Scan the box's code</button>;
    return user?.cards.length
      ? { mood: "wink", color: "bg-butter", heading: "You're registered", detail: "Tap your card at the door to check in.", action: <>{byPhone}{cancelLink}</> }
      : { mood: "curious", color: "bg-butter", heading: "You're registered", detail: "Add a card and you can check in with a tap.", action: <><button type="button" onClick={() => open("card")} className="btn w-full">Add card</button><div className="mt-2">{byPhone}{cancelLink}</div></> };
  }
  if (event.registration === "not_open") return { mood: "sleepy", color: "bg-dusk", heading: "Not open yet", detail: `Registration opens on ${formatDate(event.registrationOpens)}.` };
  if (event.registration === "closed") return { mood: "pout", color: "bg-dusk", heading: "Registration has closed", detail: "The organiser can still add you." };
  if (event.registration === "full") return { mood: "pout", color: "bg-dusk", heading: "All places are taken", detail: "A place opens up when someone cancels, so check back later." };
  return {
    mood: "waiting",
    color: "bg-mint",
    heading: "Registration is open",
    detail: `${event.placesLeft === null ? "Until" : `${event.placesLeft} ${event.placesLeft === 1 ? "place" : "places"} left, until`} ${formatDate(event.registrationCloses)}`,
    action: user ? (
      <button type="button" disabled={register.isPending} onClick={() => register.mutate()} className="btn w-full">{register.isPending ? "Registering..." : "Register"}</button>
    ) : (
      <Link to={`/login?next=/event/${event.id}`} className="btn w-full">Log in to register</Link>
    ),
  };
}

function StatusPanel({ event }: { event: EventInfo }) {
  const { mood, color, heading, detail, action } = usePanel(event);
  return (
    <div className="lg:sticky lg:top-28">
      <PeekingMod mood={mood} />
      <div className={`rounded-3xl border-2 border-line p-6 text-center transition-colors duration-300 ${color}`}>
        <div role="status">
          <h2 className="text-2xl">{heading}</h2>
          {detail && <p className="mt-1 text-lg">{detail}</p>}
        </div>
        {action && <div className="mt-5">{action}</div>}
      </div>
    </div>
  );
}

// In the picture's own shape. Only very long or very tall ones get space around them.
function Picture({ event, ratio }: { event: EventInfo; ratio: number }) {
  return (
    <div style={{ width: `min(100%, ${ratio * 34}rem)` }}>
      <EventImage src={event.image} date={event.startDate} sizes="(min-width: 1024px) 40rem, 100vw" eager fits={ratio === event.imageRatio} style={{ aspectRatio: ratio }} className="rounded-3xl" />
    </div>
  );
}

export default function EventDetail() {
  const { id = "" } = useParams();
  const { data: event, error, refetch } = useEvent(id);
  if (error instanceof ApiError && error.status === 404) return <NotFound />;
  if (!event) return error ? <LoadError error={error} onRetry={() => void refetch()} /> : <Loading label="Loading the event" />;

  const ratio = Math.min(3, Math.max(0.5, event.imageRatio ?? 1.6));
  // Upright and square pictures stand next to the title, wide ones go across.
  const isBeside = Boolean(event.image) && ratio < 1.25;
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-4 pb-16 sm:px-6">
      <title>{`${event.title} | ModTap`}</title>
      <BackLink />
      <div className={`mt-2 grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-6 ${isBeside ? "lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr]" : "lg:grid-cols-[minmax(0,1fr)_22rem] lg:grid-rows-[auto_auto_1fr]"}`}>
        <div className={`min-w-0 ${isBeside ? "lg:col-start-2 lg:row-start-1" : "lg:row-start-2"}`}>
          <h1 className="text-4xl leading-tight wrap-anywhere sm:text-5xl">{event.title}</h1>
          <div className="mt-5 space-y-2 text-lg">
            <Fact icon={CalendarDays}>{formatDateRange(event.startDate, event.endDate, fullDate)}</Fact>
            <Fact icon={Clock}>{formatTime(event.startTime)} to {formatTime(event.endTime)}</Fact>
            <Fact icon={MapPin}>{event.location || "Place to be announced"}</Fact>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            {event.status !== "ended" && <a href={`/api/events/${event.id}/calendar.ics`} className="btn-quiet px-5"><CalendarPlus className="size-5" aria-hidden="true" /> Add to calendar</a>}
            <button type="button" onClick={() => void shareEvent(event)} className="btn-quiet px-5"><Share className="size-5" aria-hidden="true" /> Share</button>
          </div>
        </div>
        <div className={isBeside ? "lg:col-start-3 lg:row-span-2 lg:row-start-1" : "lg:col-start-2 lg:row-span-3 lg:row-start-1"}>
          <StatusPanel event={event} />
        </div>
        {event.image && <div className={`lg:col-start-1 lg:row-start-1 ${isBeside ? "lg:row-span-2" : ""}`}><Picture event={event} ratio={ratio} /></div>}
        <div className={`min-w-0 max-w-2xl space-y-8 text-lg ${isBeside ? "lg:col-start-2 lg:row-start-2" : "lg:row-start-3"}`}>
          {event.description && (
            <section>
              <h2 className="mb-2 text-2xl">About this event</h2>
              <p className="leading-relaxed whitespace-pre-line wrap-anywhere">{event.description}</p>
            </section>
          )}
          {event.contact && (
            <section>
              <h2 className="mb-2 text-2xl">Questions?</h2>
              <p className="wrap-anywhere">Ask the organiser: <Contact value={event.contact} /></p>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
