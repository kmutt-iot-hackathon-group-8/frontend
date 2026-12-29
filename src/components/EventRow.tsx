import { MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import type { EventInfo } from "../lib/api";
import { formatWhen } from "../lib/dates";
import Badges from "./Badges";
import EventImage from "./EventImage";

const people = (count: number) => `${count} ${count === 1 ? "person" : "people"}`;

export default function EventRow({ event, to }: { event: EventInfo; to: string }) {
  return (
    <article className="reveal panel relative flex flex-col overflow-hidden transition-colors has-[h3_a:hover]:border-line sm:flex-row">
      {/* Across the top on a phone, at the side when there's room. Without a picture it only holds the date. */}
      <EventImage src={event.image} date={event.startDate} crop className={`${event.image ? "aspect-video sm:m-3 sm:mr-0 sm:self-center sm:rounded-xl" : "py-4"} w-full sm:w-72 sm:py-0`} />
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 px-4 py-4 sm:min-h-36 sm:px-6">
        <h3 className="text-lg leading-snug wrap-anywhere sm:text-2xl">
          <Link to={to} viewTransition className="after:absolute after:inset-0 after:rounded-3xl">{event.title}</Link>
        </h3>
        <p className={event.status === "ongoing" ? "font-semibold text-teal" : "font-semibold"}>{formatWhen(event)}</p>
        <p className="flex min-w-0 items-center gap-1.5 text-soft">
          <MapPin className="size-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{event.location || "Place to be announced"}</span>
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5 empty:hidden">
          <Badges event={event} />
          {event.attendeeCount > 0 && <span className="text-[15px] text-soft">{people(event.attendeeCount)}</span>}
        </div>
      </div>
    </article>
  );
}
