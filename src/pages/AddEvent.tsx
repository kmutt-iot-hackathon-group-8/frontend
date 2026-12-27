import { Page } from "../components/BackLink";
import EventForm from "../components/EventForm";

export default function AddEvent() {
  return (
    <Page title="New event" back="/created-events">
      <EventForm />
    </Page>
  );
}
