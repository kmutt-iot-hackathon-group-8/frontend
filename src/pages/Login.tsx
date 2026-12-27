import type { MouseEvent } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import AccountPage, { OtherWay } from "../components/AccountPage";
import ClaimNotice from "../components/ClaimNotice";
import Field, { FormMessage } from "../components/Field";
import GoogleLogin from "../components/GoogleLogin";
import { api, type Claimed, type User } from "../lib/api";
import { safeNext, withoutProblem } from "../lib/paths";
import { queryClient, useOptions, useUser } from "../lib/queries";
import { refreshAll, useAfterClaim, useClaim } from "../lib/useClaim";
import { useSubmit } from "../lib/useSubmit";

export default function Login() {
  const [params] = useSearchParams();
  const rest = withoutProblem(params);
  const token = params.get("claim");
  const next = safeNext(params.get("next"));
  const navigate = useNavigate();
  const { data: user } = useUser();
  const claim = useClaim(token);
  const afterClaim = useAfterClaim();
  const { errors, message, pending, onSubmit } = useSubmit(async (values) => {
    const result = await claim.sendWith((card) => api.post<{ user: User; claimed?: Claimed }>("/auth/login", { ...values, claim: card }));
    queryClient.setQueryData(["me"], result.user);
    refreshAll();
    if (result.claimed) await afterClaim(result.claimed);
    else await navigate(next, { replace: true });
  });

  const { mail } = useOptions();
  // The email that's already typed goes along.
  function keepEmail(click: MouseEvent<HTMLAnchorElement>) {
    click.preventDefault();
    const field = click.currentTarget.closest("form")?.elements.namedItem("email");
    void navigate("/forgot-password", { state: { email: field instanceof HTMLInputElement ? field.value : "" } });
  }

  if (user && !pending) return <Navigate to={token ? `/register?${rest}` : next} replace />;

  return (
    <AccountPage title="Log in">
      <title>Log in | ModTap</title>
      <ClaimNotice claim={claim} />
      {token && <OtherWay question="No account yet?" to={`/register?${rest}`} action="Sign up" className="mb-6" />}
      <GoogleLogin page="/login" next={next} />
      <form onSubmit={(event) => void onSubmit(event)} noValidate className="space-y-5">
        <Field label="Email" name="email" type="email" autoComplete="email" error={errors.email} />
        <div>
          <Field label="Password" name="password" type="password" autoComplete="current-password" error={errors.password} />
          {mail && <Link to="/forgot-password" onClick={keepEmail} className="link mt-1 inline-flex min-h-11 items-center">Forgot your password?</Link>}
        </div>
        <FormMessage>{message}</FormMessage>
        <button type="submit" disabled={pending} className="btn w-full">{pending ? "Logging in..." : "Log in"}</button>
      </form>
      {!token && <OtherWay question="No account yet?" to={`/register?${rest}`} action="Sign up" className="mt-6" />}
    </AccountPage>
  );
}
