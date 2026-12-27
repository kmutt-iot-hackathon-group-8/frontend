import { CalendarDays, Clock, ImagePlus } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useBeforeUnload, useBlocker, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { api, type EventInfo } from "../lib/api";
import { copiedTimes, moveEnd, newEventTimes, today } from "../lib/dates";
import { queryClient } from "../lib/queries";
import { shrinkPicture } from "../lib/shrinkPicture";
import { putBoxOnEvent } from "../lib/useBoxCodes";
import { useSubmit } from "../lib/useSubmit";
import { ConfirmDialog } from "./Dialog";
import Field, { FormMessage, TextArea } from "./Field";

function PicturePicker({ current, onPick }: { current: string | null; onPick: (file: Promise<File> | null) => void }) {
  const id = useId();
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const shown = preview ?? current;

  function pick(file: File | undefined) {
    if (!file) return;
    setError("");
    const small = shrinkPicture(file);
    // Handed over before it's ready, so saving right away waits for it.
    onPick(small);
    small.then(
      (ready) => setPreview(URL.createObjectURL(ready)),
      (problem: Error) => {
        setError(problem.message);
        onPick(null);
      },
    );
  }

  return (
    <div>
      <label
        htmlFor={id}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => { event.preventDefault(); pick(event.dataTransfer.files[0]); }}
        className={`relative flex w-full cursor-pointer items-center justify-center overflow-hidden rounded-3xl border-2 border-line bg-cream transition-colors hover:bg-mint has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-teal ${shown ? "min-h-32" : "h-32 border-dashed sm:aspect-4/3 sm:h-auto"}`}
      >
        {shown && <img src={shown} alt="" className="max-h-[42rem] w-full object-contain" />}
        <span className={`btn-quiet ${shown ? "absolute right-4 bottom-4" : ""}`}>
          <ImagePlus className="size-5" aria-hidden="true" />
          {shown ? "Change picture" : "Add a picture"}
        </span>
        <input
          id={id}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          onChange={(event) => { pick(event.target.files?.[0]); event.target.value = ""; }}
        />
      </label>
      <p role="alert" className="mt-2 font-semibold text-danger empty:hidden">{error}</p>
    </div>
  );
}

async function pictureOf({ id, image }: EventInfo) {
  if (!image) return null;
  const response = await fetch(image);
  if (!response.ok) throw new Error("Please add it again.");
  const picture = await response.blob();
  return new File([picture], `event-${id}`, { type: picture.type });
}

// `event` is the one being changed, `copyOf` one to start a new event from.
export default function EventForm({ event, copyOf }: { event?: EventInfo; copyOf?: EventInfo }) {
  const filled = event ?? copyOf;
  const navigate = useNavigate();
  // Set when a box waits for this event.
  const setup = useSearchParams()[0].get("setup");
  const [picture, setPicture] = useState<Promise<File> | null>(null);
  const [changed, setChanged] = useState(false);
  const [done, setDone] = useState<number | null>(null);
  const leaving = useBlocker(changed && done === null);
  useBeforeUnload((unload) => { if (changed && done === null) unload.preventDefault(); });

  const { errors, message, pending, onSubmit } = useSubmit(async (values) => {
    const { event: result } = event
      ? await api.put<{ event: EventInfo }>(`/events/${event.id}`, values)
      : await api.post<{ event: EventInfo }>("/events", values);
    let pictureProblem = "";
    if (picture || copyOf?.image) {
      try {
        const file = picture ? await picture : copyOf && (await pictureOf(copyOf));
        if (file) await api.put(`/events/${result.id}/image`, file);
      } catch (error) {
        pictureProblem = error instanceof Error ? error.message : "Please try again.";
      }
    }
    let boxProblem = "";
    if (setup) {
      try {
        await putBoxOnEvent(setup, result);
      } catch (error) {
        boxProblem = error instanceof Error ? error.message : "Please try again.";
      }
    }
    await queryClient.invalidateQueries();
    if (boxProblem) toast.error(`The event is saved, but the box isn't connected. ${boxProblem}`, { duration: 10_000 });
    if (pictureProblem) toast.error(`The event is saved, but the picture isn't. ${pictureProblem}`, { duration: 10_000 });
    // A box that waited for this event has its own message.
    if (!pictureProblem && !setup) toast.success(event ? "Changes saved" : "Event created");
    setDone(result.id);
  });

  // Leaves only once the page knows it's saved, so the question about unsaved changes stays closed.
  useEffect(() => {
    if (done !== null) void navigate(`/event/${done}/attendees`, { replace: true });
  }, [done, navigate]);

  const [times] = useState(() => event ?? (copyOf ? copiedTimes(copyOf) : newEventTimes()));
  const start = useRef({ date: times.startDate, time: times.startTime });
  const lastDay = useRef(times.endDate);

  // Keeps the other dates right when one of them changes.
  function follow(form: HTMLFormElement, changed: string) {
    const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
    const [startDate, startTime, endDate, endTime, closes] = ["startDate", "startTime", "endDate", "endTime", "registrationCloses"].map(field);
    if ((changed === "startDate" || changed === "startTime") && startDate.value && startTime.value) {
      const now = { date: startDate.value, time: startTime.value };
      const end = moveEnd(start.current, now, { date: endDate.value, time: endTime.value });
      endDate.value = end.date;
      endTime.value = end.time;
      start.current = now;
    }
    // Registration goes on until the event ends, unless another day was picked.
    if (endDate.value) {
      if (closes.value === lastDay.current || closes.value > endDate.value) closes.value = endDate.value;
      lastDay.current = endDate.value;
    }
    endDate.min = startDate.value;
    closes.min = field("registrationOpens").value;
    closes.max = endDate.value;
  }

  const date = { type: "date", icon: CalendarDays } as const;
  const time = { type: "time", icon: Clock } as const;
  return (
    <form
      noValidate
      onSubmit={(submit) => void onSubmit(submit)}
      onChange={(change) => {
        setChanged(true);
        follow(change.currentTarget, (change.target as HTMLInputElement).name);
      }}
    >
      <div className="grid gap-6 sm:gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-12">
        <PicturePicker current={filled?.image ?? null} onPick={(file) => { setPicture(file); setChanged(true); }} />
        <div className="space-y-6">
          <Field label="Title" name="title" placeholder="Event name" maxLength={120} defaultValue={filled?.title} error={errors.title} />
          <div className="grid grid-cols-2 gap-x-3 gap-y-5">
            <Field {...date} label="Start date" name="startDate" defaultValue={times.startDate} error={errors.startDate} />
            <Field {...date} label="End date" name="endDate" defaultValue={times.endDate} error={errors.endDate} />
            <Field {...time} label="Start time" name="startTime" defaultValue={times.startTime} error={errors.startTime} />
            <Field {...time} label="End time" name="endTime" defaultValue={times.endTime} error={errors.endTime} />
          </div>
          <h2 className="pt-2 text-xl">Registration</h2>
          <div className="grid grid-cols-2 gap-x-3 gap-y-5">
            <Field {...date} label="Opens" name="registrationOpens" defaultValue={event?.registrationOpens ?? today()} error={errors.registrationOpens} />
            <Field {...date} label="Closes" name="registrationCloses" defaultValue={event?.registrationCloses ?? times.endDate} error={errors.registrationCloses} />
          </div>
          <Field label="Places" name="places" type="number" inputMode="numeric" min={1} placeholder="No limit" hint="People can still check in at the door when it's full" defaultValue={filled?.places ?? ""} error={errors.places} />
        </div>
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-2 lg:gap-12">
        <TextArea label="About the event" name="description" placeholder="What happens, and what should people bring?" maxLength={5000} defaultValue={filled?.description} error={errors.description} className="h-52" />
        <div className="space-y-6">
          <Field label="Contact" name="contact" placeholder="Email or phone number" maxLength={200} defaultValue={filled?.contact} error={errors.contact} />
          <Field label="Location" name="location" placeholder="Where is it?" maxLength={200} defaultValue={filled?.location} error={errors.location} />
        </div>
      </div>
      <div className="mt-10 flex flex-col items-center justify-end gap-4 sm:flex-row">
        <FormMessage>{message || (Object.keys(errors).length > 0 ? "Please check the highlighted fields." : "")}</FormMessage>
        <button type="submit" disabled={pending} className="btn w-full px-10 sm:w-auto">
          {event ? (pending ? "Saving..." : "Save changes") : pending ? "Creating..." : "Create event"}
        </button>
      </div>
      {leaving.state === "blocked" && (
        <ConfirmDialog title="Leave without saving?" action="Leave" pending={false} onConfirm={() => leaving.proceed()} onClose={() => leaving.reset()}>
          What you changed on this page will be lost.
        </ConfirmDialog>
      )}
    </form>
  );
}
