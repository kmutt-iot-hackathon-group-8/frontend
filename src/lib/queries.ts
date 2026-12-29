import { QueryClient, useMutation, useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { api, ApiError, type Attendee, type Box, type BoxSetup, type EventInfo, type Logins, type OwnBox, type User } from "./api";

export const queryClient: QueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      retry: (count, error) => count < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
    mutations: {
      onSuccess: () => queryClient.invalidateQueries(),
      onError: (error) => {
        toast.error(error.message);
      },
    },
  },
});

const SIGNED_IN = "signed-in";
// Only a hint for the first paint. The server still decides who you are.
export const wasSignedIn = () => localStorage.getItem(SIGNED_IN) !== null;

export function useUser() {
  return useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const { user } = await api.get<{ user: User | null }>("/auth/me");
      if (user) localStorage.setItem(SIGNED_IN, "1");
      else localStorage.removeItem(SIGNED_IN);
      return user;
    },
    staleTime: Infinity,
  });
}

// What this server can do. `undefined` until it has said so.
export function useOptions(): { google?: boolean; mail?: boolean } {
  const { data } = useQuery({
    queryKey: ["options"],
    queryFn: () => api.get<{ google: boolean; mail: boolean }>("/auth/options"),
    staleTime: Infinity,
  });
  return data ?? {};
}

export function useLogins() {
  return useQuery({ queryKey: ["logins"], queryFn: () => api.get<Logins>("/me/logins") });
}

type EventPage = { events: EventInfo[]; next: number | null };

// A list of events, 200 at a time. `data` holds every page fetched so far.
function useEventList(key: string[], path: string, more: { enabled?: boolean; keep?: boolean } = {}) {
  return useInfiniteQuery({
    queryKey: ["events", ...key],
    queryFn: ({ pageParam }) => api.get<EventPage>(pageParam ? `${path}${path.includes("?") ? "&" : "?"}after=${pageParam}` : path),
    initialPageParam: 0,
    getNextPageParam: (page) => page.next,
    select: ({ pages }) => pages.flatMap((page) => page.events),
    enabled: more.enabled,
    placeholderData: more.keep ? (previous) => previous : undefined,
  });
}

export const useEvents = (search: string) => useEventList(["all", search], `/events?q=${encodeURIComponent(search)}`, { keep: true });

export const useMyEvents = (kind: "created" | "registered", enabled = true) => useEventList([kind], `/me/events/${kind}`, { enabled });

export function useEvent(id: string) {
  return useQuery({
    queryKey: ["events", "one", id],
    queryFn: async () => (await api.get<{ event: EventInfo }>(`/events/${id}`)).event,
  });
}

export function useAttendees(id: string) {
  return useQuery({
    queryKey: ["attendees", id],
    queryFn: async () => (await api.get<{ attendees: Attendee[] }>(`/events/${id}/attendees`)).attendees,
  });
}

export function useBoxes(eventId: number) {
  return useQuery({
    queryKey: ["boxes", eventId],
    queryFn: async () => (await api.get<{ boxes: Box[] }>(`/events/${eventId}/boxes`)).boxes,
  });
}

export function useOwnBoxes() {
  return useQuery({
    queryKey: ["boxes", "own"],
    queryFn: async () => (await api.get<{ boxes: OwnBox[] }>("/me/boxes")).boxes,
  });
}

export function useBoxSetup(token: string) {
  return useQuery({
    queryKey: ["setup", token],
    queryFn: () => api.get<BoxSetup>(`/setups/${encodeURIComponent(token)}`),
    staleTime: 0,
  });
}

export function useDeleteEvent() {
  return useMutation({
    mutationFn: (event: EventInfo) => api.delete(`/events/${event.id}`),
    onSuccess: (_result, event) => {
      queryClient.removeQueries({ queryKey: ["events", "one", String(event.id)] });
      void queryClient.invalidateQueries();
      toast.success(`"${event.title}" was deleted`);
    },
  });
}

// With `stay`, the link that's open keeps working for whoever logs in next.
export function useLogout({ stay = false } = {}) {
  const client = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: () => api.post("/auth/logout"),
    onSuccess: async () => {
      if (!stay) await navigate("/", { flushSync: true });
      client.removeQueries({ predicate: (query) => query.queryKey[0] !== "me" && query.queryKey[0] !== "claim" });
      client.setQueryData(["me"], null);
    },
  });
}
