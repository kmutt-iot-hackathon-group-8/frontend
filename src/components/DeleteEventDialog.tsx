import type { EventInfo } from "../lib/api";
import { useDeleteEvent } from "../lib/queries";
import { ConfirmDialog } from "./Dialog";

export default function DeleteEventDialog({ event, onClose, onDeleted }: { event: EventInfo; onClose: () => void; onDeleted: () => void }) {
  const remove = useDeleteEvent();
  return (
    <ConfirmDialog
      title="Delete this event?"
      action={remove.isPending ? "Deleting..." : "Delete"}
      pending={remove.isPending}
      onClose={onClose}
      onConfirm={() => remove.mutate(event, { onSuccess: onDeleted })}
    >
      "{event.title}" and its attendee list will be gone for good.
    </ConfirmDialog>
  );
}
