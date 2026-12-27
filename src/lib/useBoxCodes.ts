import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { api, ApiError, type BoxSetup, type BoxState, type ClaimInfo, type EventInfo } from "./api";
import type { BoxCode } from "./paths";
import { queryClient } from "./queries";
import { formatName } from "./text";
import { takeClaim, useAfterClaim } from "./useClaim";

const readClaim = (token: string) => api.get<ClaimInfo>(`/claims/${encodeURIComponent(token)}`);
const setupPath = (token: string) => `/setups/${encodeURIComponent(token)}`;

export function sayBoxIsReady(box: string, event: Pick<EventInfo, "id" | "title">) {
  // The live update about this says the same thing, so they share an id.
  toast.success(`${box} is ready`, { id: `box-${event.id}`, description: formatName(event.title) });
  void queryClient.invalidateQueries({ queryKey: ["boxes"] });
}

export async function putBoxOnEvent(setup: string, event: Pick<EventInfo, "id" | "title">) {
  const { name } = await api.post<BoxState>(setupPath(setup), { eventId: event.id });
  sayBoxIsReady(name, event);
}

// Whichever code the box shows, this gets the one that sets it up. A new card on its screen is linked on the way.
async function setupFrom(code: BoxCode, eventId?: number) {
  if ("setup" in code) return code.setup;
  const { event } = await readClaim(code.claim);
  if (event) throw new ApiError(409, event.id === eventId ? "This box is already on this event." : `This box is in use for "${formatName(event.title)}".`);
  const { setup } = await takeClaim(code.claim);
  toast.success("Card linked");
  if (!setup) throw new ApiError(403, "Your card is linked, but this box belongs to someone else. Ask them to share it.");
  return setup;
}

// What a box's code does depends on what you were about to do. Each of these throws the reason when it can't.
export function useBoxCodes() {
  const navigate = useNavigate();
  const afterClaim = useAfterClaim();
  return {
    async linkCard(code: BoxCode) {
      if ("setup" in code || !(await readClaim(code.claim)).hasCard) throw new ApiError(400, "This code has no new card in it. Tap your card on the box first.");
      await afterClaim(await takeClaim(code.claim));
    },
    async useHere(code: BoxCode) {
      if ("setup" in code) await navigate(`/setup/${encodeURIComponent(code.setup)}`, { replace: true });
      else await afterClaim(await takeClaim(code.claim));
    },
    async connect(code: BoxCode, event: EventInfo) {
      await putBoxOnEvent(await setupFrom(code, event.id), event);
    },
    async startEvent(code: BoxCode) {
      const setup = await setupFrom(code);
      await api.get<BoxSetup>(setupPath(setup)); // finds out now if the box can't be used, not after the form
      await navigate(`/add-event?setup=${encodeURIComponent(setup)}`, { replace: true });
    },
  };
}
