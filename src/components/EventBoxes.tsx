import { useMutation } from "@tanstack/react-query";
import { Pencil, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { api, type Box, type EventInfo } from "../lib/api";
import { queryClient, useBoxes } from "../lib/queries";
import { useDialog } from "../lib/useDialog";
import { useSubmit } from "../lib/useSubmit";
import Dialog, { ConfirmDialog } from "./Dialog";
import Field, { FormMessage } from "./Field";
import HostIcon from "./HostIcon";

function RenameBox({ path, box, onClose }: { path: string; box: Box; onClose: () => void }) {
  const { errors, message, pending, onSubmit } = useSubmit(async (values) => {
    await api.patch(`${path}/${box.id}`, values);
    void queryClient.invalidateQueries({ queryKey: ["boxes"] });
    onClose();
  });
  return (
    <Dialog label="Name this box" onClose={onClose}>
      <form noValidate onSubmit={(event) => void onSubmit(event)} className="space-y-6">
        <h2 className="text-2xl">Name this box</h2>
        <Field label="Name" name="name" autoFocus autoComplete="off" maxLength={40} placeholder="Front door" defaultValue={box.name} error={errors.name} />
        <FormMessage>{message}</FormMessage>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={onClose} className="btn-quiet px-3">Cancel</button>
          <button type="submit" disabled={pending} className="btn px-3">{pending ? "Saving..." : "Save"}</button>
        </div>
      </form>
    </Dialog>
  );
}

export default function EventBoxes({ event }: { event: EventInfo }) {
  const { data: boxes } = useBoxes(event.id);
  const { open } = useDialog();
  const [renaming, setRenaming] = useState<Box | null>(null);
  const [removing, setRemoving] = useState<Box | null>(null);
  const path = `/events/${event.id}/boxes`;
  const remove = useMutation({
    mutationFn: (box: Box) => api.delete(`${path}/${box.id}`),
    onSuccess: (_result, box) => {
      setRemoving(null);
      void queryClient.invalidateQueries({ queryKey: ["boxes"] });
      toast.success(`${box.name} is free again`);
    },
  });
  if (!boxes || event.status === "ended") return null;
  return (
    <section aria-label="Check-in boxes" className="panel p-5 sm:px-6">
      <h2 className="text-xl">{boxes.length > 1 ? "Check-in boxes" : "Check-in box"}</h2>
      {boxes.length === 0 ? (
        <p className="mt-1">None yet. Connect one, and people can check in with a tap.</p>
      ) : (
        <ul className="mt-2 divide-y-2 divide-edge">
          {boxes.map((box) => (
            <li key={box.id} className="flex min-h-14 items-center gap-3">
              <span aria-hidden="true" className={`size-3 shrink-0 rounded-full ${box.online ? "bg-teal" : "border-2 border-soft"}`} />
              <span className="min-w-0 flex-1 wrap-anywhere">
                <span className="font-semibold">{box.name}</span> <span className="text-soft">{box.online ? "is on" : "is off"}</span>
              </span>
              <button type="button" aria-label={`Rename ${box.name}`} onClick={() => setRenaming(box)} className="flex size-12 items-center justify-center rounded-full text-soft hover:bg-cream">
                <Pencil className="size-5" aria-hidden="true" />
              </button>
              <button type="button" aria-label={`Remove ${box.name}`} onClick={() => setRemoving(box)} className="flex size-12 items-center justify-center rounded-full text-soft hover:bg-cream">
                <X className="size-5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <button type="button" onClick={() => open("box", { event: String(event.id) })} className={`mt-4 w-full ${boxes.length > 0 ? "btn-quiet" : "btn"}`}>
        <HostIcon className="size-5" /> {boxes.length > 0 ? "Connect another box" : "Connect a box"}
      </button>
      {renaming && <RenameBox path={path} box={renaming} onClose={() => setRenaming(null)} />}
      {removing && (
        <ConfirmDialog title={`Stop using ${removing.name}?`} action={remove.isPending ? "Stopping..." : "Stop using it"} pending={remove.isPending} onConfirm={() => remove.mutate(removing)} onClose={() => setRemoving(null)}>
          Card taps on it won't count for this event any more. To use it again, connect it again.
        </ConfirmDialog>
      )}
    </section>
  );
}
