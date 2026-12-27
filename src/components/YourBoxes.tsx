import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { api, type OwnBox } from "../lib/api";
import { queryClient, useOwnBoxes } from "../lib/queries";
import { ConfirmDialog } from "./Dialog";

const refresh = () => queryClient.invalidateQueries({ queryKey: ["boxes"] });

export default function YourBoxes() {
  const { data: boxes } = useOwnBoxes();
  const [leaving, setLeaving] = useState<OwnBox | null>(null);
  const share = useMutation({
    mutationFn: ({ box, shared }: { box: OwnBox; shared: boolean }) => api.patch(`/me/boxes/${box.id}`, { shared }),
    onSuccess: refresh,
  });
  const giveUp = useMutation({
    mutationFn: (box: OwnBox) => api.delete(`/me/boxes/${box.id}`),
    onSuccess: (_result, box) => {
      setLeaving(null);
      void refresh();
      toast.success(`${box.name} is no longer yours`);
    },
  });
  if (!boxes?.length) return null;
  return (
    <section aria-labelledby="your-boxes">
      <h2 id="your-boxes" className="text-2xl">Your boxes</h2>
      <ul className="mt-4 space-y-4">
        {boxes.map((box) => (
          <li key={box.id} className="panel p-5">
            <p className="flex items-center gap-3 text-lg font-semibold wrap-anywhere">
              <span aria-hidden="true" className={`size-3 shrink-0 rounded-full ${box.online ? "bg-teal" : "border-2 border-soft"}`} />
              {box.name} {box.online ? "is on" : "is off"}
            </p>
            <p className="mt-1 wrap-anywhere">
              {box.event ? <>Used for <Link to={`/event/${box.event.id}`} className="link">{box.event.title}</Link></> : <>Free. To use it, open one of <Link to="/created-events" className="link">your events</Link> and connect it there.</>}
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-6">
              <label className="flex min-h-11 items-center gap-3">
                <input
                  type="checkbox"
                  checked={share.isPending && share.variables.box.id === box.id ? share.variables.shared : box.shared}
                  disabled={share.isPending}
                  onChange={(event) => share.mutate({ box, shared: event.target.checked })}
                  className="size-5 accent-teal"
                />
                Other organisers can use it too
              </label>
              <button type="button" aria-label={`Remove ${box.name} from your account`} onClick={() => setLeaving(box)} className="min-h-11 font-semibold text-danger underline underline-offset-3">
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>
      {leaving && (
        <ConfirmDialog title={`Remove ${leaving.name}?`} action={giveUp.isPending ? "Removing..." : "Remove"} pending={giveUp.isPending} onConfirm={() => giveUp.mutate(leaving)} onClose={() => setLeaving(null)}>
          It stops checking people in, and belongs to the next person who sets it up.
        </ConfirmDialog>
      )}
    </section>
  );
}
