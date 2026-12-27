import { toast } from "sonner";
import type { EventInfo } from "./api";
import { isPhone } from "./device";

export async function shareEvent({ id, title }: Pick<EventInfo, "id" | "title">) {
  const url = `${location.origin}/event/${id}`;
  try {
    if (isPhone && "share" in navigator) return await navigator.share({ title, url });
    await navigator.clipboard.writeText(url);
    toast.success("Link copied");
  } catch (error) {
    // Closing the share sheet isn't a problem. Without https there's no clipboard, so show the link to copy.
    if (!(error instanceof DOMException && error.name === "AbortError")) toast(url, { duration: 15_000 });
  }
}
