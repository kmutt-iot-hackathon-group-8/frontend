import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

// Goes back to where you were, or to `fallback` when this was the first page you opened.
export default function BackLink({ fallback = "/" }: { fallback?: string }) {
  const navigate = useNavigate();
  const isFirstPage = useLocation().key === "default";
  return (
    <Link
      to={fallback}
      onClick={(event) => {
        if (isFirstPage || event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        void navigate(-1);
      }}
      className="-ml-2 inline-flex min-h-12 items-center gap-2 rounded-full px-2 pr-4 font-semibold text-teal hover:bg-mint"
    >
      <ArrowLeft className="size-5" aria-hidden="true" /> Back
    </Link>
  );
}

type PageProps = { title: string; children: ReactNode; back?: string; aside?: ReactNode };

export function Page({ title, children, back, aside }: PageProps) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-16 sm:px-6 sm:pt-10">
      <title>{`${title} | ModTap`}</title>
      {back && <BackLink fallback={back} />}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 sm:mb-8">
        <h1 className="text-3xl leading-tight sm:text-4xl">{title}</h1>
        {aside}
      </div>
      {children}
    </main>
  );
}
