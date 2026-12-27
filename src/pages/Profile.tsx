import { CalendarPlus } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Page } from "../components/BackLink";
import Field, { FormMessage } from "../components/Field";
import { GoogleConnection } from "../components/GoogleLogin";
import YourBoxes from "../components/YourBoxes";
import YourCards from "../components/YourCards";
import YourData, { ConfirmNotice } from "../components/YourData";
import { api, type User } from "../lib/api";
import { queryClient, useLogins, useLogout, useUser } from "../lib/queries";
import { useDialog } from "../lib/useDialog";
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

function HostEvents() {
  const { open } = useDialog();
  return (
    <section aria-labelledby="host">
      <h2 id="host" className="text-2xl">Your events</h2>
      <p className="mt-1 text-lg">Host something and let people check in with a tap.</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
        <button type="button" onClick={() => open("event")} className="btn px-5"><CalendarPlus className="size-5" aria-hidden="true" /> Add event</button>
        <Link to="/created-events" className="link inline-flex min-h-11 items-center">Events you host</Link>
      </div>
    </section>
  );
}

export default function Profile() {
  const { data: user } = useUser();
  const logout = useLogout();
  if (!user) return null;
  return (
    <Page title="Your account" aside={<button type="button" disabled={logout.isPending} onClick={() => logout.mutate()} className="btn-quiet px-5">Log out</button>}>
      <ConfirmNotice user={user} />
      <div className="grid items-start gap-x-16 gap-y-12 lg:grid-cols-[22rem_1fr]">
        <div className="space-y-12">
          <YourCards user={user} />
          <HostEvents />
        </div>
        <div className="max-w-xl space-y-12">
          <AccountForm user={user} />
          <GoogleConnection />
          <YourBoxes />
          <YourData user={user} />
        </div>
      </div>
    </Page>
  );
}
