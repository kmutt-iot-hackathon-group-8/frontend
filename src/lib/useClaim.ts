import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { api, ApiError, type Claimed } from "./api";
import { queryClient } from "./queries";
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

// Gives the claim to the person who's logged in, then shows what it was for.
export function useTakeClaim(onError: (error: Error) => void) {
  const navigate = useNavigate();
  return useMutation({
    mutationFn: (token: string) => api.post<{ claimed: Claimed }>(`/claims/${encodeURIComponent(token)}`),
    onSuccess: async ({ claimed }) => {
      await navigate(claimed.event ? `/event/${claimed.event.id}` : "/profile", { replace: true });
      void queryClient.invalidateQueries({ predicate: (query) => query.queryKey[0] !== "claim" });
      announceClaim(claimed);
    },
    onError,
  });
}

export function announceClaim(claimed: Claimed | undefined) {
  if (!claimed) return;
  if (claimed.event) {
    toast.success(claimed.hasCard ? "Card linked. You're checked in" : "You're checked in", { id: `checked-in-${claimed.event.id}`, description: formatName(claimed.event.title), duration: 8000 });
  } else {
    toast.success("Card linked. You can tap it to check in.", { duration: 8000 });
  }
}
