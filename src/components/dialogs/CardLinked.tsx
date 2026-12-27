import { useNavigate } from "react-router-dom";
import { api, type User } from "../../lib/api";
import { queryClient } from "../../lib/queries";
import { useSubmit } from "../../lib/useSubmit";
import Field, { FormMessage } from "../Field";
import Mod from "../Mod";
import { Panel, Title } from "./parts";

// With `setup`, the box where the card was linked is still free.
export default function CardLinked({ user, setup, onClose }: { user: User; setup: string | null; onClose: () => void }) {
  const navigate = useNavigate();
  const card = user.cards.at(-1);
  const asksName = user.cards.length > 1 && card && !card.name;
  const { errors, message, pending, onSubmit } = useSubmit(async ({ name, then }) => {
    if (asksName && name) {
      const result = await api.patch<{ user: User }>(`/me/cards/${card.id}`, { name });
      queryClient.setQueryData(["me"], result.user);
    }
    if (then === "box" && setup) await navigate(`/setup/${encodeURIComponent(setup)}`, { replace: true });
    else onClose();
  });
  return (
    <Panel label="Card linked" onClose={onClose}>
      <Mod mood="happy" standing className="w-40" />
      <div role="status">
        <Title>Card linked!</Title>
        <p className="mt-2 text-balance">Tap it at the door of any event to check in.</p>
      </div>
      <form noValidate onSubmit={(event) => void onSubmit(event)} className="w-full space-y-4">
        {asksName && <div className="text-left"><Field label="Name this card" name="name" autoComplete="off" maxLength={40} placeholder="Student ID" hint="So you can tell your cards apart" error={errors.name} /></div>}
        <FormMessage>{message}</FormMessage>
        <button type="submit" disabled={pending} className="btn w-full">Done</button>
        {setup && (
          <div className="space-y-2">
            <button type="submit" name="then" value="box" disabled={pending} className="btn-quiet w-full">Use this box for my event</button>
            <p className="text-base text-balance text-soft">The box you just tapped is free.</p>
          </div>
        )}
      </form>
    </Panel>
  );
}
