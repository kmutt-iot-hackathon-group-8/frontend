import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import AccountPage from "../components/AccountPage";
import Field, { FormMessage } from "../components/Field";
import { api, ApiError, type User } from "../lib/api";
import { queryClient } from "../lib/queries";
import { refreshAll } from "../lib/useClaim";
import { useSubmit } from "../lib/useSubmit";

export default function ResetPassword() {
  const token = useSearchParams()[0].get("token") ?? "";
  const navigate = useNavigate();
  const [isOver, setIsOver] = useState(!token);
  const { errors, message, pending, onSubmit } = useSubmit(async ({ password }) => {
    try {
      const { user } = await api.post<{ user: User }>("/auth/reset", { token, password });
      queryClient.setQueryData(["me"], user);
      refreshAll();
      await navigate("/", { replace: true });
      toast.success("Password changed. You're logged in.");
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 410)) throw error;
      setIsOver(true);
    }
  });
  if (isOver) {
    return (
      <AccountPage title="This link doesn't work any more" mood="sorry">
        <title>Set a new password | ModTap</title>
        <p role="alert" className="mb-6 text-center text-lg text-balance">It works once, and only for an hour. Get a new one to continue.</p>
        <Link to="/forgot-password" replace className="btn w-full">Get a new link</Link>
      </AccountPage>
    );
  }
  return (
    <AccountPage title="Set a new password">
      <title>Set a new password | ModTap</title>
      <form onSubmit={(event) => void onSubmit(event)} noValidate className="space-y-5">
        <Field label="New password" name="password" type="password" autoComplete="new-password" autoFocus hint="At least 8 characters" error={errors.password} />
        <FormMessage>{message}</FormMessage>
        <button type="submit" disabled={pending} className="btn w-full">{pending ? "Saving..." : "Save and log in"}</button>
      </form>
    </AccountPage>
  );
}
