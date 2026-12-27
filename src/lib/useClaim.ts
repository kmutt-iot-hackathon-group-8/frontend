import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, type Claimed } from "./api";
import { formatName } from "./text";

// The link in the box's QR code carries a claim: a card that's waiting for its owner.
export function useClaim(token: string | null) {
  return useQuery({
    queryKey: ["claim", token],
    queryFn: () => api.get<Claimed>(`/claims/${encodeURIComponent(token ?? "")}`),
    enabled: token !== null,
    retry: false,
    refetchOnWindowFocus: false,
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
