import { useMutation } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { api } from "../lib/api";
import { loginProblem, withoutProblem } from "../lib/paths";
import { useLogins, useOptions } from "../lib/queries";

function GoogleLogo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 shrink-0">
      <path fill="#4285f4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z" />
      <path fill="#34a853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.100.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5h-4v3.1A12 12 0 0 0 12 24z" />
      <path fill="#fbbc05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8z" />
      <path fill="#ea4335" d="M12 4.8c1.8 0 3.300.6 4.6 1.8L20 3.1A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" />
    </svg>
  );
}

// Leaves for Google, which sends people back to `next`, or to `back` when it didn't work.
function useGoogle(path: "/auth/sign-in/social" | "/auth/link-social", next: string, back: string) {
  return useMutation({
    mutationFn: () => api.post<{ url: string }>(path, { provider: "google", callbackURL: next, errorCallbackURL: back }),
    onSuccess: ({ url }) => window.location.assign(url),
  });
}

function Problem({ code }: { code: string | null }) {
  return <p role="alert" className="mb-6 rounded-2xl bg-rose p-4 font-semibold empty:hidden">{loginProblem(code)}</p>;
}

export default function GoogleLogin({ page, next }: { page: "/login" | "/register"; next: string }) {
  const [params] = useSearchParams();
  const back = withoutProblem(params);
  // With a card waiting, the sign-up page is where it gets linked.
  const google = useGoogle("/auth/sign-in/social", back.has("claim") ? `/register?${back}` : next, `${page}?${back}`);
  const { google: isShown } = useOptions();
  return (
    <>
      <Problem code={params.get("error")} />
      {isShown !== false && (
        // Its place is kept while the server is asked, so the form under it doesn't jump.
        <div className={isShown ? "" : "invisible"}>
          <button type="button" disabled={google.isPending} onClick={() => google.mutate()} className="btn-quiet w-full border-line text-ink">
            <GoogleLogo /> Continue with Google
          </button>
          <p className="my-6 flex items-center gap-4 before:h-0.5 before:flex-1 before:bg-edge after:h-0.5 after:flex-1 after:bg-edge">or with your email</p>
        </div>
      )}
    </>
  );
}

export function GoogleConnection() {
  const [params] = useSearchParams();
  const { data } = useLogins();
  const connect = useGoogle("/auth/link-social", "/profile", "/profile");
  const { google } = useOptions();
  if (!google || !data) return null;
  return (
    <section aria-labelledby="google">
      <h2 id="google" className="mb-4 text-2xl">Google</h2>
      <Problem code={params.get("error")} />
      {data.hasGoogle
        ? <p className="flex min-h-12 items-center gap-3 text-lg"><GoogleLogo /> Connected. You can log in with it.</p>
        : <button type="button" disabled={connect.isPending} onClick={() => connect.mutate()} className="btn-quiet border-line text-ink"><GoogleLogo /> Connect Google</button>}
    </section>
  );
}
