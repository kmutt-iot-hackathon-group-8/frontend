export type AttendeeStatus = "registered" | "present" | "absent";

export type EventInfo = {
  id: number;
  title: string;
  description: string;
  image: string | null;
  imageRatio: number | null; // width divided by height
  location: string;
  contact: string;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  registrationOpens: string;
  registrationCloses: string;
  status: "upcoming" | "ongoing" | "ended";
  registration: "not_open" | "open" | "full" | "closed";
  places: number | null; // null: no limit
  placesLeft: number | null;
  attendeeCount: number;
  isOwner: boolean;
  myStatus: AttendeeStatus | null;
};

export type User = { id: number; firstName: string; lastName: string; email: string; emailConfirmed: boolean; cards: Card[] };
export type Card = { id: number; number: string; name: string | null };
export type Logins = { hasPassword: boolean; hasGoogle: boolean };
export type Attendee = { id: number; name: string; email: string; status: AttendeeStatus; checkedInAt: string | null };
export type EventSummary = { id: number; title: string };
export type Box = { id: number; name: string; online: boolean };
export type OwnBox = Box & { shared: boolean; event: EventSummary | null };
export type BoxState = { name: string; event: EventSummary | null };
export type PickableEvent = Pick<EventInfo, "id" | "title" | "status" | "startDate" | "endDate" | "startTime" | "endTime">;
export type BoxSetup = { box: { name: string }; current: number | null; events: PickableEvent[] };
export type ClaimInfo = { hasCard: boolean; event: EventSummary | null };
// open: nobody's card yet. linked: someone else's, or nobody is logged in to tell.
export type CardLinkInfo = { state: "open" | "linked" | "yours" };
export type Claimed = ClaimInfo & { setup: string | null }; // setup: the box is free, and this sets it up

export class ApiError extends Error {
  readonly status: number;
  readonly fields: Record<string, string>;

  constructor(status: number, message: string, fields: Record<string, string> = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

type Failure = { message?: string; fields?: Record<string, string> };

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const isFile = body instanceof File;
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": isFile ? body.type : "application/json" },
      body: body === undefined || isFile ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection and try again.");
  }
  const isJson = response.headers.get("content-type")?.includes("application/json") ?? false;
  const data: unknown = isJson ? await response.json() : undefined;
  if (!response.ok) {
    const failure = (data ?? {}) as Failure;
    throw new ApiError(response.status, failure.message ?? "Something went wrong. Please try again.", failure.fields);
  }
  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T = void>(path: string, body?: unknown) => request<T>("POST", path, body),
  put: <T = void>(path: string, body: unknown) => request<T>("PUT", path, body),
  patch: <T = void>(path: string, body: unknown) => request<T>("PATCH", path, body),
  delete: <T = void>(path: string) => request<T>("DELETE", path),
};
