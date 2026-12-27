import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import AccountPage, { OtherWay } from "../components/AccountPage";
import ClaimNotice from "../components/ClaimNotice";
import Field, { FormMessage } from "../components/Field";
import GoogleLogin from "../components/GoogleLogin";
import { api, type Claimed, type User } from "../lib/api";
import { safeNext, withoutProblem } from "../lib/paths";
import { queryClient, useUser } from "../lib/queries";
import { announceClaim, useClaim } from "../lib/useClaim";
import { useSubmit } from "../lib/useSubmit";

export default function Login() {
  const [params] = useSearchParams();
  const rest = withoutProblem(params);
  const token = params.get("claim");
  const next = safeNext(params.get("next"));
  const navigate = useNavigate();
  const { data: user } = useUser();
  const claim = useClaim(token);
  const { errors, message, pending, onSubmit } = useSubmit(async (values) => {
    const result = await claim.sendWith((card) => api.post<{ user: User; claimed?: Claimed }>("/auth/login", { ...values, claim: card }));
    await navigate(result.claimed?.event ? `/event/${result.claimed.event.id}` : next, { replace: true });
    queryClient.setQueryData(["me"], result.user);
    void queryClient.invalidateQueries({ predicate: (query) => query.queryKey[0] !== "claim" });
    announceClaim(result.claimed);
  });

  if (user && !pending) return <Navigate to={token ? `/register?${rest}` : next} replace />;

  return (
    <AccountPage title="Log in">
      <title>Log in | ModTap</title>
      <ClaimNotice claim={claim} />
      {token && <OtherWay question="No account yet?" to={`/register?${rest}`} action="Sign up" className="mb-6" />}
      <GoogleLogin page="/login" next={next} />
      <form onSubmit={(event) => void onSubmit(event)} noValidate className="space-y-5">
        <Field label="Email" name="email" type="email" autoComplete="email" error={errors.email} />
        <Field label="Password" name="password" type="password" autoComplete="current-password" error={errors.password} />
        <FormMessage>{message}</FormMessage>
        <button type="submit" disabled={pending} className="btn w-full">{pending ? "Logging in..." : "Log in"}</button>
      </form>
      {!token && <OtherWay question="No account yet?" to={`/register?${rest}`} action="Sign up" className="mt-6" />}
    </AccountPage>
  );
}
