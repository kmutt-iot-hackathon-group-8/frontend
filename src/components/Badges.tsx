import type { AttendeeStatus, EventInfo } from "../lib/api";

const base = "rounded-full px-3 py-0.5 text-sm font-semibold whitespace-nowrap";
const mine: Record<AttendeeStatus, readonly [string, string]> = {
  present: ["Checked in", "bg-mint"],
  absent: ["Absent", "bg-rose"],
  registered: ["Registered", "bg-butter"],
};

// Only what the rest of the page doesn't already say.
export default function Badges({ event }: { event: EventInfo }) {
  const couldJoin = event.status !== "ended" && !event.myStatus && !event.isOwner;
  return (
    <>
      {event.isOwner && <span className={`${base} bg-coral`}>Your event</span>}
      {event.myStatus && <span className={`${base} ${mine[event.myStatus][1]}`}>{mine[event.myStatus][0]}</span>}
      {couldJoin && event.registration === "closed" && <span className={`${base} bg-dusk`}>Registration closed</span>}
      {couldJoin && event.registration === "full" && <span className={`${base} bg-dusk`}>Full</span>}
    </>
  );
}
