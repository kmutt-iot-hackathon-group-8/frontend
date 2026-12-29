import { useMutation, useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Loading, LoadError } from "../components/States";
import { Step, SwitchAccount } from "../components/Step";
import { api, ApiError, type CardLinkInfo } from "../lib/api";
import { withDialog } from "../lib/dialogs";
import { queryClient, useUser } from "../lib/queries";

// TODO(techdebt): The card page has no browser test in the repo
// Where the link on a card leads. Opening it changes nothing: the card is linked when its new owner says so.
export default function CardLink() {
  const { code = "" } = useParams();
  const { data: user } = useUser();
  const navigate = useNavigate();
  const path = `/card-links/${encodeURIComponent(code)}`;
  const { data: card, error, refetch } = useQuery({
    queryKey: ["card-link", code, user?.id ?? null],
    queryFn: () => api.get<CardLinkInfo>(path),
    enabled: user !== undefined,
    staleTime: 0,
  });
  const link = useMutation({
    mutationFn: () => api.post(path),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["me"] });
      await navigate(`/profile${withDialog("", "linked")}`, { replace: true });
      void queryClient.invalidateQueries();
    },
    onError: () => void refetch(),
  });
  const back = `next=${encodeURIComponent(`/card/${code}`)}`;

  if (error instanceof ApiError && error.status === 404) {
    return (
      <Step title="Card link" heading="This link doesn't work" mood="sorry">
        <p role="alert" className="mt-2">{error.message}</p>
        <Link to="/" className="btn mt-6">See events</Link>
      </Step>
    );
  }
  if (!card || user === undefined) return error ? <LoadError error={error} onRetry={() => void refetch()} /> : <Loading label="Finding the card" />;

  if (card.state === "yours") {
    return (
      <Step title="Your card" heading="This card is yours" mood="happy">
        <p className="mt-2">Tap it at the door of any event to check in.</p>
        <Link to="/" className="btn mt-6">See events</Link>
      </Step>
    );
  }
  if (card.state === "linked") {
    return (
      <Step title="Card link" heading="This card is taken" mood="sorry">
        <p className="mt-2">{user ? "It's linked to another account." : "It's linked to an account. If it's yours, log in."}</p>
        {!user && <Link to={`/login?${back}`} className="btn mt-6">Log in</Link>}
        <SwitchAccount />
      </Step>
    );
  }
  if (!user) {
    return (
      <Step title="Link a card" heading="Make this card yours" mood="curious">
        <p className="mt-2">With an account, a tap at the door of an event checks you in.</p>
        <div className="mt-6 flex flex-col items-center gap-3">
          <Link to={`/register?${back}`} className="btn">Sign up</Link>
          <Link to={`/login?${back}`} className="btn-quiet">Log in</Link>
        </div>
      </Step>
    );
  }
  return (
    <Step title="Link a card" heading="Link this card?" mood="curious">
      <p className="mt-2">Then a tap at the door of any event checks you in.</p>
      <p role="alert" className="mt-3 font-semibold text-danger empty:hidden">{link.error?.message}</p>
      <button type="button" disabled={link.isPending} onClick={() => link.mutate()} className="btn mt-6">{link.isPending ? "Linking..." : "Link this card"}</button>
      <SwitchAccount />
    </Step>
  );
}
