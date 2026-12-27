// Only paths on this site, so a crafted login link can't send people elsewhere.
export function safeNext(next: string | null) {
  return next && /^\/(?![/\\])/.test(next) ? next : "/";
}
