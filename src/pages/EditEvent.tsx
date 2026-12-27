import { useParams } from "react-router-dom";
import { Page } from "../components/BackLink";
import { NotFound } from "../components/ErrorPage";
import EventForm from "../components/EventForm";
import { Loading, LoadError } from "../components/States";
import { ApiError } from "../lib/api";
import { useEvent } from "../lib/queries";

export default function EditEvent() {
  const { id = "" } = useParams();
  const { data: event, error, refetch } = useEvent(id);
  if (event && !event.isOwner) return <NotFound />;
  if (error instanceof ApiError && error.status === 404) return <NotFound />;
  return (
    <Page title="Edit event" back={`/event/${id}/attendees`}>
      {event ? <EventForm key={event.id} event={event} /> : error ? <LoadError error={error} onRetry={() => void refetch()} /> : <Loading />}
    </Page>
  );
}
