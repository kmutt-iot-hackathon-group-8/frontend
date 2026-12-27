import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Page } from "../components/BackLink";
import CardArt from "../components/CardArt";
import CardLinker from "../components/CardLinker";
import { ConfirmDialog } from "../components/Dialog";
import Field, { FormMessage } from "../components/Field";
import { GoogleConnection } from "../components/GoogleLogin";
import YourBoxes from "../components/YourBoxes";
import { api, type User } from "../lib/api";
import { queryClient, useLogins, useLogout, useUser } from "../lib/queries";
import { useSubmit } from "../lib/useSubmit";

function AccountForm({ user }: { user: User }) {
  const [newPassword, setNewPassword] = useState("");
  const hasPassword = useLogins().data?.hasPassword ?? true;
  const { errors, message, pending, onSubmit } = useSubmit(async ({ newPassword: password, currentPassword, ...values }, form) => {
    const result = await api.patch<{ user: User }>("/me", password ? { ...values, newPassword: password, currentPassword } : values);
    queryClient.setQueryData(["me"], result.user);
    for (const name of ["newPassword", "currentPassword"]) {
      const input = form.elements.namedItem(name);
      if (input instanceof HTMLInputElement) input.value = "";
    }
    setNewPassword("");
    if (password) void queryClient.invalidateQueries({ queryKey: ["logins"] });
    toast.success("Changes saved");
  });
  return (
    <form noValidate onSubmit={(event) => void onSubmit(event)} className="space-y-5">
      <h2 className="text-2xl">Your details</h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="First name" name="firstName" autoComplete="given-name" defaultValue={user.firstName} error={errors.firstName} />
        <Field label="Last name" name="lastName" autoComplete="family-name" defaultValue={user.lastName} error={errors.lastName} />
      </div>
      <Field label="Email" name="email" type="email" autoComplete="email" defaultValue={user.email} error={errors.email} />
      <Field label={hasPassword ? "New password" : "Password"} name="newPassword" type="password" autoComplete="new-password" hint={hasPassword ? "Leave empty to keep the one you have" : "Add one to log in with your email too"} onChange={(event) => setNewPassword(event.target.value)} error={errors.newPassword} />
      {hasPassword && newPassword && <Field label="Current password" name="currentPassword" type="password" autoComplete="current-password" error={errors.currentPassword} />}
      <FormMessage>{message}</FormMessage>
      <button type="submit" disabled={pending} className="btn">{pending ? "Saving..." : "Save"}</button>
    </form>
  );
}

function YourCard({ user, onLink }: { user: User; onLink: () => void }) {
  const [unlinking, setUnlinking] = useState(false);
  const unlink = useMutation({
    mutationFn: () => api.delete<{ user: User }>("/me/card"),
    onSuccess: (result) => {
      queryClient.setQueryData(["me"], result.user);
      setUnlinking(false);
      toast.success("Card unlinked");
    },
  });
  return (
    <section aria-labelledby="your-card">
      <h2 id="your-card" className="mb-4 text-2xl">Your card</h2>
      {user.cardId ? (
        <>
          <CardArt name={`${user.firstName} ${user.lastName}`} note={user.cardId} className="max-w-80" />
          <p className="mt-4 text-lg">Tap it at the door of any event to check in.</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button type="button" onClick={onLink} className="btn-quiet px-5">Change card</button>
            <button type="button" onClick={() => setUnlinking(true)} className="btn-quiet border-danger px-5 text-danger hover:bg-rose">Unlink</button>
          </div>
        </>
      ) : (
        <>
          <div aria-hidden="true" className="aspect-[1.6] max-w-80 rounded-[8%/12.8%] border-2 border-dashed border-line bg-cream" />
          <p className="mt-4 text-lg">No card yet. Any card a phone can read works, like a student ID or a bus card.</p>
          <button type="button" onClick={onLink} className="btn mt-3">Link a card</button>
        </>
      )}
      {unlinking && (
        <ConfirmDialog title="Unlink this card?" action="Unlink" pending={unlink.isPending} onConfirm={() => unlink.mutate()} onClose={() => setUnlinking(false)}>
          Tapping it at the door won't check you in any more.
        </ConfirmDialog>
      )}
    </section>
  );
}

export default function Profile() {
  const { data: user } = useUser();
  const [params, setParams] = useSearchParams();
  const logout = useLogout();
  if (!user) return null;
  return (
    <Page title="Your account" aside={<button type="button" disabled={logout.isPending} onClick={() => logout.mutate()} className="btn-quiet px-5">Log out</button>}>
      <div className="grid items-start gap-x-16 gap-y-12 lg:grid-cols-[22rem_1fr]">
        <YourCard user={user} onLink={() => setParams({ link: "1" }, { replace: true })} />
        <div className="max-w-xl space-y-12">
          <AccountForm user={user} />
          <GoogleConnection />
          <YourBoxes />
        </div>
      </div>
      {params.has("link") && <CardLinker user={user} onClose={() => setParams({}, { replace: true })} />}
    </Page>
  );
}
