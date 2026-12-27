import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import AccountPage from "../components/AccountPage";
import { api, ApiError } from "../lib/api";
import { queryClient, useUser } from "../lib/queries";

export default function ConfirmEmail() {
  const token = useSearchParams()[0].get("token") ?? "";
  const { data: user } = useUser();
  const { data, error, refetch } = useQuery({
    queryKey: ["confirm", token],
    queryFn: async () => {
      const result = await api.post<{ email: string }>("/auth/confirm", { token });
      void queryClient.invalidateQueries({ queryKey: ["me"] });
      return result;
    },
    staleTime: Infinity,
  });
  const isOver = error instanceof ApiError && error.status >= 400 && error.status < 500;
  const title = data ? "Email confirmed" : isOver ? "This link doesn't work any more" : error ? "That didn't work" : "One moment...";
  return (
    <AccountPage title={title} mood={data ? "happy" : error ? "sorry" : "curious"}>
      <title>Confirm your email | ModTap</title>
      <p role="status" className="mb-6 text-center text-lg text-balance wrap-anywhere">
        {data ? `${data.email} is yours, and you're all set.` : isOver ? "You can send a new one from your account." : error?.message}
      </p>
      {error && !isOver
        ? <button type="button" onClick={() => void refetch()} className="btn w-full">Try again</button>
        : (data || isOver) && <Link to={data ? "/" : "/profile"} className="btn w-full">{data ? "See events" : user ? "Open your account" : "Log in"}</Link>}
    </AccountPage>
  );
}
