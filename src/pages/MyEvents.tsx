import { Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { Page } from "../components/BackLink";
import EventRow from "../components/EventRow";
import ShowMore from "../components/ShowMore";
import { ListSkeleton, LoadError, Notice } from "../components/States";
import { groupEvents } from "../lib/dates";
import { useMyEvents } from "../lib/queries";
import { useDialog } from "../lib/useDialog";

function EventList({ kind }: { kind: "created" | "registered" }) {
  const { open } = useDialog();
  const list = useMyEvents(kind);
  const { data: events, error, refetch } = list;
  if (!events) return error ? <LoadError error={error} onRetry={() => void refetch()} /> : <ListSkeleton />;
  if (events.length === 0) {
    return kind === "created" ? (
      <Notice mood="curious">
        <p>You haven't made an event yet.</p>
        <button type="button" onClick={() => open("event")} className="btn">Make your first event</button>
      </Notice>
    ) : (
      <Notice mood="curious">
        <p>You haven't registered for an event yet.</p>
        <Link to="/" className="btn">See all events</Link>
      </Notice>
    );
  }
  return (
    <div className="max-w-4xl space-y-10">
      {groupEvents(events).map((group) => (
        <section key={group.name}>
          <h2 className="mb-3 text-xl">{group.name}</h2>
          <div className="grid gap-4">
            {group.events.map((event) => <EventRow key={event.id} event={event} to={kind === "created" ? `/event/${event.id}/attendees` : `/event/${event.id}`} />)}
          </div>
        </section>
      ))}
      <ShowMore list={list} />
    </div>
  );
}

export function CreatedEvents() {
  const { data: events } = useMyEvents("created");
  const { open } = useDialog();
  return (
    <Page title="Events you host" aside={events && events.length > 0 && <button type="button" onClick={() => open("event")} className="btn"><Plus className="size-5" aria-hidden="true" /> New event</button>}>
      <EventList kind="created" />
    </Page>
  );
}

export function RegisteredEvents() {
  return (
    <Page title="Events you're going to">
      <EventList kind="registered" />
    </Page>
  );
}
