import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, ApiError, type Claimed } from "./api";
import { formatName } from "./text";

// The link in the box's QR code carries a claim: a card that's waiting for its owner.
export function useClaim(token: string | null) {
  const claim = useQuery({
    queryKey: ["claim", token],
    queryFn: () => api.get<Claimed>(`/claims/${encodeURIComponent(token ?? "")}`),
    enabled: token !== null,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const isDead = claim.error instanceof ApiError && claim.error.status === 410;

  // Logs in or signs up with the card. Only a link the server turned down is left out, so a card is never dropped quietly.
  async function sendWith<T>(send: (claim: string | undefined) => Promise<T>) {
    const used = isDead || token === null ? undefined : token;
    try {
      return await send(used);
    } catch (error) {
      if (used && error instanceof ApiError && error.status === 410) {
        await claim.refetch();
        throw new ApiError(410, "The link stopped working before you were done. You can go on without it and link your card later.");
      }
      throw error;
    }
  }
  return { ...claim, sendWith };
}

export function announceClaim(claimed: Claimed | undefined) {
  if (!claimed) return;
  if (claimed.event) {
    toast.success(claimed.hasCard ? "Card linked. You're checked in" : "You're checked in", { id: `checked-in-${claimed.event.id}`, description: formatName(claimed.event.title), duration: 8000 });
  } else {
    toast.success("Card linked. You can tap it to check in.", { duration: 8000 });
  }
}
