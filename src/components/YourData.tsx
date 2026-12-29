import { useMutation } from "@tanstack/react-query";
import { Download, Trash2 } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { api, type User } from "../lib/api";
import { queryClient, useLogins, useMyEvents, useOptions } from "../lib/queries";
import { useSubmit } from "../lib/useSubmit";
import Dialog from "./Dialog";
import Field, { FormMessage } from "./Field";

export function ConfirmNotice({ user }: { user: User }) {
  const { mail } = useOptions();
  const send = useMutation({
    mutationFn: () => api.post("/me/confirm-email"),
    onSuccess: () => toast.success("Sent. Check your email."),
  });
  if (!mail || user.emailConfirmed) return null;
  return (
    <div className="mb-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-3xl bg-butter p-5 text-lg">
      <p className="min-w-0 wrap-anywhere">Confirm your email with the link we sent to <strong>{user.email}</strong>.</p>
      <button type="button" disabled={send.isPending || send.isSuccess} onClick={() => send.mutate()} className="btn-quiet px-5">{send.isPending ? "Sending..." : "Send it again"}</button>
    </div>
  );
}

function DeleteAccount({ user, onClose }: { user: User; onClose: () => void }) {
  const navigate = useNavigate();
  const { data: logins } = useLogins();
  const hosted = useMyEvents("created");
  const hosting = hosted.data?.length ?? 0;
  const all = hosted.hasNextPage;
  const { errors, message, pending, onSubmit } = useSubmit(async (values) => {
    await api.post("/me/delete", values);
    // Away from here before the user is gone, or this page sends them to log in.
    await navigate("/", { replace: true, flushSync: true });
    queryClient.setQueryData(["me"], null);
    void queryClient.invalidateQueries();
    toast.success("Your account is deleted");
  });
  return (
    <Dialog label="Delete your account?" onClose={onClose}>
      <form noValidate onSubmit={(event) => void onSubmit(event)} className="space-y-5">
        <h2 className="text-2xl">Delete your account?</h2>
        <p className="text-lg">Your details, cards and registrations are removed right away. {hosting > 0 && `So ${hosting === 1 ? "is the event" : all ? "are all the events" : `are the ${hosting} events`} you host, with ${hosting === 1 ? "its" : "their"} attendee list${hosting === 1 ? "" : "s"}. `}This can't be undone.</p>
        {logins?.hasPassword === false
          ? <Field label={`Type ${user.email} to confirm`} name="email" type="email" autoComplete="off" error={errors.email} />
          : <Field label="Your password" name="password" type="password" autoComplete="current-password" error={errors.password} />}
        <FormMessage>{message}</FormMessage>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={onClose} className="btn-quiet px-3">Cancel</button>
          <button type="submit" disabled={pending || !logins} className="btn-danger px-3">{pending ? "Deleting..." : "Delete"}</button>
        </div>
      </form>
    </Dialog>
  );
}

export default function YourData({ user }: { user: User }) {
  const [deleting, setDeleting] = useState(false);
  return (
    <section aria-labelledby="your-data">
      <h2 id="your-data" className="mb-4 text-2xl">Your data</h2>
      <div className="flex flex-wrap gap-3">
        <a href="/api/me/data" download="modtap-data.json" className="btn-quiet px-5"><Download className="size-5" aria-hidden="true" /> Download a copy</a>
        <button type="button" onClick={() => setDeleting(true)} className="btn-quiet border-danger px-5 text-danger hover:bg-rose"><Trash2 className="size-5" aria-hidden="true" /> Delete account</button>
      </div>
      {deleting && <DeleteAccount user={user} onClose={() => setDeleting(false)} />}
    </section>
  );
}
