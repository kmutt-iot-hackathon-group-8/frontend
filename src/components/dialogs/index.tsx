import { Navigate, useLocation, useSearchParams } from "react-router-dom";
import type { User } from "../../lib/api";
import { useEvent } from "../../lib/queries";
import { useDialog } from "../../lib/useDialog";
import AddEvent from "./AddEvent";
import CardLinked from "./CardLinked";
import ConnectBox from "./ConnectBox";
import LinkCard from "./LinkCard";
import ScanBox from "./ScanBox";

function ConnectBoxTo({ eventId, onClose }: { eventId: string; onClose: () => void }) {
  const { data: event } = useEvent(eventId);
  return event?.isOwner && event.status !== "ended" ? <ConnectBox event={event} onClose={onClose} /> : null;
}

export default function OpenDialog({ user }: { user: User | null }) {
  const [params] = useSearchParams();
  const { pathname, search } = useLocation();
  const { close } = useDialog();
  const name = params.get("open");
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(pathname + search)}`} replace />;
  switch (name) {
    case "card":
      return <LinkCard user={user} onClose={close} />;
    case "linked":
      return <CardLinked user={user} setup={params.get("setup")} onClose={close} />;
    case "event":
      return <AddEvent onClose={close} />;
    case "box":
      return <ConnectBoxTo eventId={params.get("event") ?? ""} onClose={close} />;
    case "scan":
      return <ScanBox onClose={close} />;
    default:
      return null;
  }
}
