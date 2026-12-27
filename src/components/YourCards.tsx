import { useMutation } from "@tanstack/react-query";
import { Eye, EyeOff, Pencil, Plus, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { api, type Card, type User } from "../lib/api";
import { hideNumber } from "../lib/cards";
import { queryClient } from "../lib/queries";
import { useDialog } from "../lib/useDialog";
import { useSubmit } from "../lib/useSubmit";
import CardArt from "./CardArt";
import Dialog, { ConfirmDialog } from "./Dialog";
import Field, { FormMessage } from "./Field";

const MOST_CARDS = 5;
const iconButton = "flex size-11 shrink-0 items-center justify-center rounded-full text-soft hover:bg-cream";

const nameOf = (card: Card) => card.name ?? `Card ending in ${card.number.slice(-2)}`;
const keep = ({ user }: { user: User }) => queryClient.setQueryData(["me"], user);

function NameCard({ card, onClose }: { card: Card; onClose: () => void }) {
  const { errors, message, pending, onSubmit } = useSubmit(async (values) => {
    keep(await api.patch<{ user: User }>(`/me/cards/${card.id}`, values));
    onClose();
  });
  return (
    <Dialog label="Name this card" onClose={onClose}>
      <form noValidate onSubmit={(event) => void onSubmit(event)} className="space-y-6">
        <h2 className="text-2xl">Name this card</h2>
        <Field label="Name" name="name" autoFocus autoComplete="off" maxLength={40} placeholder="Student ID" defaultValue={card.name ?? ""} error={errors.name} />
        <FormMessage>{message}</FormMessage>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={onClose} className="btn-quiet px-3">Cancel</button>
          <button type="submit" disabled={pending} className="btn px-3">{pending ? "Saving..." : "Save"}</button>
        </div>
      </form>
    </Dialog>
  );
}

function CardRow({ card, onName, onRemove }: { card: Card; onName: () => void; onRemove: () => void }) {
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <li className="flex items-center gap-1 py-2">
      <div className="min-w-0 flex-1">
        <p className="font-semibold wrap-anywhere">{card.name ?? "Card"}</p>
        <p className="wrap-anywhere text-soft tabular-nums">{shown ? card.number : <><span aria-hidden="true">{hideNumber(card.number)}</span><span className="sr-only">Ends in {card.number.slice(-2)}</span></>}</p>
      </div>
      <button type="button" aria-label={`${shown ? "Hide" : "Show"} the number of ${nameOf(card)}`} onClick={() => setShown(!shown)} className={iconButton}><Icon className="size-5" aria-hidden="true" /></button>
      <button type="button" aria-label={`Name ${nameOf(card)}`} onClick={onName} className={iconButton}><Pencil className="size-5" aria-hidden="true" /></button>
      <button type="button" aria-label={`Remove ${nameOf(card)}`} onClick={onRemove} className={iconButton}><X className="size-5" aria-hidden="true" /></button>
    </li>
  );
}

export default function YourCards({ user }: { user: User }) {
  const [naming, setNaming] = useState<Card | null>(null);
  const [removing, setRemoving] = useState<Card | null>(null);
  const { open } = useDialog();
  const remove = useMutation({
    mutationFn: (card: Card) => api.delete<{ user: User }>(`/me/cards/${card.id}`),
    onSuccess: (result) => {
      keep(result);
      setRemoving(null);
      toast.success("Card removed");
    },
  });
  const { cards } = user;
  return (
    <section aria-labelledby="your-cards">
      <h2 id="your-cards" className="mb-4 text-2xl">{cards.length > 1 ? "Your cards" : "Your card"}</h2>
      {cards.length > 0 ? (
        <>
          <CardArt name={`${user.firstName} ${user.lastName}`} className="max-w-80" />
          <ul className="mt-3 divide-y-2 divide-edge">
            {cards.map((card) => <CardRow key={card.id} card={card} onName={() => setNaming(card)} onRemove={() => setRemoving(card)} />)}
          </ul>
          <p className="mt-2 text-lg">{cards.length > 1 ? "Tap any of them" : "Tap it"} at the door of an event to check in.</p>
          {cards.length < MOST_CARDS && <button type="button" onClick={() => open("card")} className="btn-quiet mt-3 px-5"><Plus className="size-5" aria-hidden="true" /> Add another card</button>}
        </>
      ) : (
        <>
          <div aria-hidden="true" className="aspect-[1.6] max-w-80 rounded-[8%/12.8%] border-2 border-dashed border-line bg-cream" />
          <p className="mt-4 text-lg">No card yet. Any card a phone can read works, like a student ID or a bus card.</p>
          <button type="button" onClick={() => open("card")} className="btn mt-3"><Plus className="size-5" aria-hidden="true" /> Add card</button>
        </>
      )}
      {naming && <NameCard card={naming} onClose={() => setNaming(null)} />}
      {removing && (
        <ConfirmDialog title="Remove this card?" action={remove.isPending ? "Removing..." : "Remove"} pending={remove.isPending} onConfirm={() => remove.mutate(removing)} onClose={() => setRemoving(null)}>
          {`${removing.name ?? nameOf(removing)} won't check you in any more.`}
        </ConfirmDialog>
      )}
    </section>
  );
}
