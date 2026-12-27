import { useMutation } from "@tanstack/react-query";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import AccountPage, { OtherWay } from "../components/AccountPage";
import ClaimNotice from "../components/ClaimNotice";
import Field, { FormMessage } from "../components/Field";
import GoogleLogin from "../components/GoogleLogin";
import { toast } from "sonner";
import { api, ApiError, type Claimed, type User } from "../lib/api";
import { safeNext, withoutProblem } from "../lib/paths";
import { queryClient, useLogout, useUser } from "../lib/queries";
import { announceClaim, useClaim } from "../lib/useClaim";
import { useSubmit } from "../lib/useSubmit";

// Someone who is already logged in scanned the code on the box.
function LinkToAccount({ user, token }: { user: User; token: string }) {
  const navigate = useNavigate();
  const claim = useClaim(token);
  const byPhone = claim.data?.hasCard === false;
  const logout = useLogout({ stay: true });
  const link = useMutation({
    mutationFn: () => api.post<{ claimed: Claimed }>(`/claims/${encodeURIComponent(token)}`),
    onSuccess: async ({ claimed }) => {
      await navigate(claimed.event ? `/event/${claimed.event.id}` : "/profile", { replace: true });
      void queryClient.invalidateQueries({ predicate: (query) => query.queryKey[0] !== "claim" });
      announceClaim(claimed);
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 410) void claim.refetch();
      else toast.error(error.message);
    },
  });
  return (
    <AccountPage title={claim.error ? "This code doesn't work" : `Hi ${user.firstName}!`} mood={claim.error ? "sorry" : "curious"}>
      <title>{byPhone ? "Check in | ModTap" : "Link your card | ModTap"}</title>
      <ClaimNotice claim={claim} />
      {claim.data && (
        <>
          <p className="mb-6 text-center text-lg wrap-anywhere">
            You're logged in as {user.email}.{user.cardId && !byPhone && " This card replaces the one you have now."}
          </p>
          <form onSubmit={(event) => { event.preventDefault(); link.mutate(); }}>
            <button type="submit" disabled={link.isPending} className="btn w-full">{byPhone ? "Check in" : "Link card"}</button>
          </form>
          <p className="mt-4 text-center">
            <button type="button" disabled={logout.isPending} onClick={() => logout.mutate()} className="link min-h-11">This isn't me</button>
          </p>
        </>
      )}
      {claim.error && <p className="text-center"><Link to="/" className="btn">See all events</Link></p>}
    </AccountPage>
  );
}

export default function Register() {
  const [params] = useSearchParams();
  const rest = withoutProblem(params);
  const token = params.get("claim");
  const next = safeNext(params.get("next"));
  const navigate = useNavigate();
  const { data: user } = useUser();
  const claim = useClaim(token);
  const { errors, message, pending, onSubmit } = useSubmit(async ({ confirmPassword, ...values }) => {
    if (values.password !== confirmPassword) {
      throw new ApiError(400, "Please check the highlighted fields.", { confirmPassword: "The passwords don't match" });
    }
    const result = await claim.sendWith((card) => api.post<{ user: User; claimed?: Claimed }>("/auth/signup", { ...values, claim: card }));
    await navigate(result.claimed?.event ? `/event/${result.claimed.event.id}` : next, { replace: true });
    queryClient.setQueryData(["me"], result.user);
    void queryClient.invalidateQueries({ predicate: (query) => query.queryKey[0] !== "claim" });
    announceClaim(result.claimed);
  });

  if (user && !pending) return token ? <LinkToAccount user={user} token={token} /> : <Navigate to={next} replace />;

  return (
    <AccountPage title="Create an account">
      <title>Sign up | ModTap</title>
      <ClaimNotice claim={claim} />
      {token && <OtherWay question="Already have an account?" to={`/login?${rest}`} action="Log in" className="mb-6" />}
      <GoogleLogin page="/register" next={next} />
      <form onSubmit={(event) => void onSubmit(event)} noValidate className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="First name" name="firstName" autoComplete="given-name" error={errors.firstName} />
          <Field label="Last name" name="lastName" autoComplete="family-name" error={errors.lastName} />
        </div>
        <Field label="Email" name="email" type="email" autoComplete="email" error={errors.email} />
        <Field label="Password" name="password" type="password" autoComplete="new-password" hint="At least 8 characters" error={errors.password} />
        <Field label="Confirm password" name="confirmPassword" type="password" autoComplete="new-password" error={errors.confirmPassword} />
        <FormMessage>{message}</FormMessage>
        <button type="submit" disabled={pending} className="btn w-full">{pending ? "Signing up..." : "Sign up"}</button>
      </form>
      {!token && <OtherWay question="Already have an account?" to={`/login?${rest}`} action="Log in" className="mt-6" />}
    </AccountPage>
  );
}
