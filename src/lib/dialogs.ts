export type DialogName = "card" | "linked" | "event" | "box" | "scan";
type Details = { event?: string; setup?: string };

// Which dialog is open is part of the address, so a phone's back button closes it and a link can open it.
export function withoutDialog(search: string) {
  const params = new URLSearchParams(search);
  for (const name of ["open", "event", "setup"]) params.delete(name);
  const rest = params.toString();
  return rest && `?${rest}`;
}

export function withDialog(search: string, name: DialogName, details: Details = {}) {
  const params = new URLSearchParams(withoutDialog(search));
  params.set("open", name);
  for (const [key, value] of Object.entries(details)) if (value) params.set(key, value);
  return `?${params}`;
}
