import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { api, ApiError, type ClaimInfo, type Claimed } from "./api";
import { withDialog } from "./dialogs";
import { queryClient } from "./queries";
import { formatName } from "./text";

// The link in the box's QR code carries a claim: a card that's waiting for its owner.
export function useClaim(token: string | null) {
  const claim = useQuery({
    queryKey: ["claim", token],
    queryFn: () => api.get<ClaimInfo>(`/claims/${encodeURIComponent(token ?? "")}`),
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

export const refreshAll = () => void queryClient.invalidateQueries({ predicate: (query) => query.queryKey[0] !== "claim" });

// Where to go once a box's code did its work, and what to say there.
export function useAfterClaim() {
  const navigate = useNavigate();
  return async (claimed: Claimed) => {
    if (claimed.event) {
      await navigate(`/event/${claimed.event.id}`, { replace: true });
      const heading = claimed.hasCard ? "Card linked. You're checked in" : "You're checked in";
      toast.success(heading, { id: `checked-in-${claimed.event.id}`, description: formatName(claimed.event.title), duration: 8000 });
    } else {
      await navigate(`/profile${withDialog("", "linked", { setup: claimed.setup ?? undefined })}`, { replace: true });
    }
  };
}

export async function takeClaim(token: string) {
  const { claimed } = await api.post<{ claimed: Claimed }>(`/claims/${encodeURIComponent(token)}`);
  refreshAll();
  return claimed;
}
