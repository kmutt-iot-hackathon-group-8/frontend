import { useSearchParams } from "react-router-dom";
import { Page } from "../components/BackLink";
import EventForm from "../components/EventForm";
import { ApiError } from "../lib/api";
import { useBoxSetup, useEvent } from "../lib/queries";
import { LoadError, Loading } from "../components/States";

function BoxNotice({ setup }: { setup: string }) {
  const { data, error } = useBoxSetup(setup);
  if (error instanceof ApiError) return <p role="alert" className="mb-6 rounded-2xl bg-rose p-4 font-semibold">{error.message} You can still create the event and connect a box afterwards.</p>;
  return data ? <p className="mb-6 rounded-2xl bg-mint p-4 font-semibold wrap-anywhere">{data.box.name} is ready for this event as soon as you create it.</p> : null;
}

function CopiedForm({ id }: { id: string }) {
  const { data: event, error, refetch } = useEvent(id);
  if (event) return <EventForm copyOf={event} />;
  return error ? <LoadError error={error} onRetry={() => void refetch()} /> : <Loading />;
}

export default function AddEvent() {
  const [params] = useSearchParams();
  const [setup, copy] = [params.get("setup"), params.get("copy")];
  return (
    <Page title="New event" back="/created-events">
      {setup && <BoxNotice setup={setup} />}
      {copy ? <CopiedForm id={copy} /> : <EventForm />}
    </Page>
  );
}
