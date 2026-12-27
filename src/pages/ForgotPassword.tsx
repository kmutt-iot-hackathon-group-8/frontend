import { useState } from "react";
import { useLocation } from "react-router-dom";
import AccountPage, { OtherWay } from "../components/AccountPage";
import Field, { FormMessage } from "../components/Field";
import { api } from "../lib/api";
import { useSubmit } from "../lib/useSubmit";

export default function ForgotPassword() {
  const { state } = useLocation() as { state: { email?: string } | null };
  const [sentTo, setSentTo] = useState("");
  const { errors, message, pending, onSubmit } = useSubmit(async ({ email }) => {
    await api.post("/auth/forgot", { email });
    setSentTo(email.trim());
  });
  if (sentTo) {
    return (
      <AccountPage title="Check your email" mood="happy">
        <title>Check your email | ModTap</title>
        <div role="status" className="space-y-3 text-center text-lg">
          <p className="wrap-anywhere">If <strong>{sentTo}</strong> has an account, a link to set a new password is on its way. It works for an hour.</p>
          <p>Nothing there? Look in your spam folder.</p>
        </div>
        <button type="button" onClick={() => setSentTo("")} className="btn-quiet mt-6 w-full">Use another email</button>
        <OtherWay question="Remembered it?" to="/login" action="Log in" className="mt-6" />
      </AccountPage>
    );
  }
  return (
    <AccountPage title="Forgot your password?" mood="curious">
      <title>Forgot your password? | ModTap</title>
      <p className="mb-6 text-center text-lg text-balance">Enter your email, and you'll get a link to set a new one.</p>
      <form onSubmit={(event) => void onSubmit(event)} noValidate className="space-y-5">
        <Field label="Email" name="email" type="email" autoComplete="email" defaultValue={state?.email} error={errors.email} />
        <FormMessage>{message}</FormMessage>
        <button type="submit" disabled={pending} className="btn w-full">{pending ? "Sending..." : "Send link"}</button>
      </form>
      <OtherWay question="Remembered it?" to="/login" action="Log in" className="mt-6" />
    </AccountPage>
  );
}
