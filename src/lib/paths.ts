// Only paths on this site, so a crafted login link can't send people elsewhere.
export function safeNext(next: string | null) {
  return next && /^\/(?![/\\])/.test(next) ? next : "/";
}

// What Better Auth puts in the address when logging in with Google didn't work.
export function loginProblem(code: string | null) {
  switch (code) {
    // They pressed cancel over there, so they know.
    case null:
    case "access_denied":
      return null;
    case "account_not_linked":
      return "Your email already has an account here. Log in with your password, then connect Google in your account.";
    case "account_already_linked_to_different_user":
      return "That Google account already belongs to another ModTap account.";
    default:
      return "That didn't work. Please try again.";
  }
}

export function withoutProblem(params: URLSearchParams) {
  const rest = new URLSearchParams(params);
  rest.delete("error");
  rest.delete("error_description");
  return rest;
}

export type BoxCode = { claim: string } | { setup: string };

// What a code on a box's screen asks for. The address in front doesn't matter, because only the token is used.
export function boxCode(text: string): BoxCode | null {
  const url = URL.parse(text);
  if (!url || !/^https?:$/.test(url.protocol)) return null;
  const isToken = (token: string | null | undefined): token is string => /^[\w-]{8,32}$/.test(token ?? "");
  const claim = url.searchParams.get("claim");
  if (url.pathname === "/register" && isToken(claim)) return { claim };
  const [, page, setup, ...more] = url.pathname.split("/");
  return page === "setup" && more.length === 0 && isToken(setup) ? { setup } : null;
}
