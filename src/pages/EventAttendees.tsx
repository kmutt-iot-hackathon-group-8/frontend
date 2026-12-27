import { useMutation } from "@tanstack/react-query";
import { Copy, Download, Pencil, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import BackLink from "../components/BackLink";
import DeleteEventDialog from "../components/DeleteEventDialog";
import Dialog, { ConfirmDialog } from "../components/Dialog";
import { NotFound } from "../components/ErrorPage";
import EventBoxes from "../components/EventBoxes";
import Field, { FormMessage, inputStyle } from "../components/Field";
import Mod from "../components/Mod";
import { Loading, LoadError, Notice } from "../components/States";
import StatusSelect from "../components/StatusSelect";
import { api, ApiError, type Attendee, type AttendeeStatus, type EventInfo } from "../lib/api";
import { attendeeCsv } from "../lib/csv";
import { formatMoment, formatWhen } from "../lib/dates";
import { queryClient, useAttendees, useEvent } from "../lib/queries";
import { useSubmit } from "../lib/useSubmit";

const STATUSES = ["registered", "present", "absent"] as const;

function download({ title }: EventInfo, attendees: Attendee[]) {
  const url = URL.createObjectURL(new Blob([attendeeCsv(attendees)], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${title.replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "event"}-attendees.csv`;
  link.click();
  // Some phones only start reading the file a moment later.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

function AddPerson({ eventId, onClose }: { eventId: number; onClose: () => void }) {
  const { errors, message, pending, onSubmit } = useSubmit(async (values) => {
    await api.post(`/events/${eventId}/attendees`, values);
    void queryClient.invalidateQueries();
    toast.success("Added to the list");
    onClose();
  });
  return (
    <Dialog label="Add a person" onClose={onClose}>
      <form noValidate onSubmit={(event) => void onSubmit(event)} className="space-y-6">
        <h2 className="text-2xl">Add a person</h2>
        <Field label="Their email" name="email" type="email" autoFocus autoComplete="off" hint="They need a ModTap account" error={errors.email} />
        <FormMessage>{message}</FormMessage>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={onClose} className="btn-quiet px-3">Cancel</button>
          <button type="submit" disabled={pending} className="btn px-3">{pending ? "Adding..." : "Add"}</button>
        </div>
      </form>
    </Dialog>
  );
}

function CheckedIn({ attendees, over }: { attendees: Attendee[]; over: boolean }) {
  const present = attendees.filter((person) => person.status === "present").length;
  return (
    <div className="flex items-end justify-between gap-2 overflow-hidden rounded-3xl border-2 border-line bg-mint pl-5 sm:gap-4 sm:pl-8">
      <p role="status" className="self-center py-6 text-lg sm:text-xl">
        <span className="block font-display leading-none"><span className="text-6xl sm:text-7xl">{present}</span> <span className="text-2xl whitespace-nowrap">checked in</span></span>
        <span className="mt-3 block">{attendees.length === 0 ? "Nobody on the list yet" : `${attendees.length} on the list`}</span>
      </p>
      {/* A new check-in makes her jump. */}
      <Mod key={present} mood={over ? "sleepy" : present > 0 ? "happy" : "waiting"} pose="wave" className="-mb-8 w-30 shrink-0 min-[22rem]:w-36 sm:mr-2 sm:w-40" />
    </div>
  );
}

function AttendeeList({ event, attendees }: { event: EventInfo; attendees: Attendee[] }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<AttendeeStatus | "all">("all");
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<Attendee | null>(null);

  const change = useMutation({
    mutationFn: ({ person, next }: { person: Attendee; next: AttendeeStatus }) => api.patch(`/events/${event.id}/attendees/${person.id}`, { status: next }),
  });
  const remove = useMutation({
    mutationFn: (person: Attendee) => api.delete(`/events/${event.id}/attendees/${person.id}`),
    onSuccess: (_result, person) => {
      setRemoving(null);
      toast.success(`${person.name} was removed`);
      void queryClient.invalidateQueries();
    },
  });

  const text = search.trim().toLowerCase();
  const shown = attendees.filter(
    (person) => (status === "all" || person.status === status) && (person.name.toLowerCase().includes(text) || person.email.toLowerCase().includes(text)),
  );

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl">People</h2>
        <div className="flex flex-wrap gap-3">
          {attendees.length > 0 && <button type="button" onClick={() => download(event, attendees)} className="btn-quiet px-5"><Download className="size-5" aria-hidden="true" /> Download</button>}
          <button type="button" onClick={() => setAdding(true)} className="btn-quiet px-5"><Plus className="size-5" aria-hidden="true" /> Add a person</button>
        </div>
      </div>
      {attendees.length > 0 && (
        <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_12rem]">
          <input type="search" aria-label="Search people" placeholder="Search by name or email" value={search} onChange={(event) => setSearch(event.target.value)} className={inputStyle} />
          <StatusSelect<AttendeeStatus | "all"> label="Show" options={["all", ...STATUSES]} value={status} onChange={setStatus} />
        </div>
      )}
      {shown.length > 0 ? (
        <ul className="panel divide-y-2 divide-edge">
          {shown.map((person) => {
            const busy = change.isPending && change.variables.person.id === person.id;
            return (
              <li key={person.id} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 py-3 pr-2 pl-5 sm:grid-cols-[1fr_11rem_auto]">
                <div className="min-w-0">
                  <h3 className="text-lg leading-snug wrap-anywhere">{person.name}</h3>
                  <p className="wrap-anywhere text-soft">{person.email}</p>
                  {person.checkedInAt && <p className="text-[15px] font-semibold text-teal">Checked in {formatMoment(person.checkedInAt)}</p>}
                </div>
                <StatusSelect
                  label={`Status of ${person.name}`}
                  options={STATUSES}
                  value={busy ? change.variables.next : person.status}
                  disabled={busy}
                  onChange={(next) => change.mutate({ person, next })}
                  className="max-sm:row-start-2 max-sm:w-44"
                />
                <button type="button" aria-label={`Remove ${person.name}`} onClick={() => setRemoving(person)} className="flex size-12 items-center justify-center rounded-full text-soft hover:bg-rose hover:text-danger">
                  <X className="size-5" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <Notice mood={attendees.length > 0 ? "dizzy" : "curious"}><p>{attendees.length > 0 ? "Nobody matches that." : "Nobody has registered yet. People who tap at the door show up here too."}</p></Notice>
      )}
      {adding && <AddPerson eventId={event.id} onClose={() => setAdding(false)} />}
      {removing && (
        <ConfirmDialog title="Remove this person?" action={remove.isPending ? "Removing..." : "Remove"} pending={remove.isPending} onConfirm={() => remove.mutate(removing)} onClose={() => setRemoving(null)}>
          {removing.name} will be taken off the list for this event.
        </ConfirmDialog>
      )}
    </section>
  );
}

export default function EventAttendees() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);
  const { data: event, error, refetch } = useEvent(id);
  const people = useAttendees(id);
  if (event && !event.isOwner) return <NotFound />;
  if (error instanceof ApiError && error.status === 404) return <NotFound />;
  const problem = error ?? people.error;
  if (!event || !people.data) {
    return problem ? <LoadError error={problem} onRetry={() => { void refetch(); void people.refetch(); }} /> : <Loading label="Loading attendees" />;
  }
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-4 pb-16 sm:px-6">
      <title>{`Attendees of ${event.title} | ModTap`}</title>
      <BackLink fallback="/created-events" />
      <div className="mt-2 mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <h1 className="text-3xl leading-tight wrap-anywhere sm:text-4xl">{event.title}</h1>
          <p className="mt-2 text-lg wrap-anywhere">{formatWhen(event)}{event.location && `, ${event.location}`}</p>
          <Link to={`/event/${event.id}`} className="link mt-1 inline-flex min-h-11 items-center">Open the event page</Link>
        </div>
        <div className="flex flex-wrap gap-2 sm:gap-3">
          <Link to={`/event/${event.id}/edit`} aria-label={`Edit ${event.title}`} className="btn-quiet px-4 sm:px-5"><Pencil className="size-5" aria-hidden="true" /> Edit</Link>
          <Link to={`/add-event?copy=${event.id}`} aria-label={`Copy ${event.title}`} className="btn-quiet px-4 sm:px-5"><Copy className="size-5" aria-hidden="true" /> Copy</Link>
          <button type="button" aria-label={`Delete ${event.title}`} onClick={() => setDeleting(true)} className="btn-quiet border-danger px-4 sm:px-5 text-danger hover:bg-rose"><Trash2 className="size-5" aria-hidden="true" /> Delete</button>
        </div>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="space-y-6 lg:order-2">
          <CheckedIn attendees={people.data} over={event.status === "ended"} />
          <EventBoxes event={event} />
        </div>
        <AttendeeList event={event} attendees={people.data} />
      </div>
      {deleting && <DeleteEventDialog event={event} onClose={() => setDeleting(false)} onDeleted={() => void navigate("/created-events", { replace: true })} />}
    </main>
  );
}
