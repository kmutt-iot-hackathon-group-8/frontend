import { useEffect } from "react";
import { toast } from "sonner";
import { queryClient } from "./queries";
import { formatName } from "./text";

const RECONNECT_MS = 3000;

type CheckIn = { eventId: number; eventTitle: string; name: string };

const refresh = (...names: string[]) =>
  void queryClient.invalidateQueries({ predicate: (query) => names.includes(String(query.queryKey[0])) });

function openStream(onDown: () => void) {
  const stream = new EventSource("/api/live");
  const on = <T,>(type: string, handle: (data: T) => void) =>
    stream.addEventListener(type, (message: MessageEvent<string>) => handle(JSON.parse(message.data) as T));

  // Catches up on anything missed while the connection was down.
  stream.onopen = () => refresh("me", "events", "attendees", "boxes");
  stream.onerror = () => {
    if (stream.readyState === EventSource.CLOSED) onDown();
  };
  on("events", () => refresh("events"));
  on("attendance", () => refresh("events", "attendees"));
  on("card-linked", () => refresh("me"));
  on("account", () => refresh("me"));
  on("boxes", () => refresh("boxes"));
  on<CheckIn>("box-added", ({ eventId, eventTitle, name }) => {
    refresh("boxes");
    toast.success(`${name} is ready`, { id: `box-${eventId}`, description: formatName(eventTitle) });
  });
  on<CheckIn>("check-in", ({ name, eventTitle }) => toast.success(`${formatName(name)} checked in`, { description: formatName(eventTitle) }));
  on<CheckIn>("checked-in", ({ eventId, eventTitle }) =>
    toast.success("You're checked in", { id: `checked-in-${eventId}`, description: formatName(eventTitle), duration: 8000 }),
  );
  return stream;
}

// Browsers allow only a few open connections per site, so a tab in the background gives its one up.
export function useLiveUpdates(userId: number | undefined) {
  useEffect(() => {
    let stream: EventSource | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;
    const stop = () => {
      clearTimeout(retry);
      stream?.close();
      stream = undefined;
    };
    const start = () => {
      stop();
      stream = openStream(() => {
        retry = setTimeout(start, RECONNECT_MS);
      });
    };
    const follow = () => (document.hidden ? stop() : start());
    follow();
    document.addEventListener("visibilitychange", follow);
    return () => {
      document.removeEventListener("visibilitychange", follow);
      stop();
    };
  }, [userId]);
}
