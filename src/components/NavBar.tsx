import { CalendarDays, CircleUserRound, Search, Ticket, type LucideIcon } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import head from "../assets/mod-head.webp";
import type { User } from "../lib/api";
import { useUser } from "../lib/queries";
import HostIcon from "./HostIcon";

export function Logo() {
  return (
    <Link to="/" viewTransition className="flex items-center gap-2 rounded-full font-display text-2xl">
      <img src={head} alt="" width={48} height={48} className="size-11 rounded-full border-2 border-line bg-mint sm:size-12" />
      ModTap
    </Link>
  );
}

function SearchForm({ className, autoFocus = false }: { className: string; autoFocus?: boolean }) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const query = params.get("q") ?? "";
  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get("q")).trim();
    void navigate(text ? `/?q=${encodeURIComponent(text)}` : "/");
  }
  return (
    <form role="search" onSubmit={search} className={`relative ${className}`}>
      <input
        key={query}
        name="q"
        type="search"
        aria-label="Search events by name or place"
        placeholder="Search events"
        defaultValue={query}
        autoFocus={autoFocus}
        enterKeyHint="search"
        className="h-12 w-full rounded-full border-2 border-line bg-white pr-13 pl-5 placeholder:text-soft"
      />
      <button type="submit" aria-label="Search" className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-full text-teal">
        <Search className="size-5" strokeWidth={2.5} aria-hidden="true" />
      </button>
    </form>
  );
}

const pagesFor = (user: User): { to: string; name: string; Icon: LucideIcon | typeof HostIcon }[] => [
  { to: "/", name: "Events", Icon: CalendarDays },
  { to: "/registered-events", name: "Going", Icon: Ticket },
  { to: "/created-events", name: "Hosting", Icon: HostIcon },
  { to: "/profile", name: user.firstName, Icon: CircleUserRound },
];

export default function NavBar() {
  const { data: user } = useUser();
  const location = useLocation();
  const [searchOpenAt, setSearchOpenAt] = useState<string | null>(null);
  const searchOpen = searchOpenAt === location.key;
  return (
    <>
      <header className="hood-edge sticky top-0 z-40 mb-2.5 bg-coral">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:h-18 sm:px-6">
          <Logo />
          <SearchForm className="ml-auto hidden w-64 md:block lg:w-80" />
          <button
            type="button"
            aria-label="Search"
            aria-expanded={searchOpen}
            onClick={() => setSearchOpenAt(searchOpen ? null : location.key)}
            className="ml-auto flex size-12 items-center justify-center rounded-full md:hidden"
          >
            <Search className="size-6" strokeWidth={2.5} aria-hidden="true" />
          </button>
          {user && (
            <nav aria-label="Main" className="hidden md:flex">
              {pagesFor(user).map(({ to, name }) => (
                <NavLink key={to} to={to} end viewTransition className="flex min-h-12 max-w-36 items-center rounded-full px-4 font-display text-lg hover:bg-white/40 aria-[current=page]:bg-white">
                  <span className="truncate">{name}</span>
                </NavLink>
              ))}
            </nav>
          )}
          {user === null && (
            <nav aria-label="Main" className="flex shrink-0 items-center gap-1 sm:gap-2">
              <Link to="/login" viewTransition className="flex min-h-12 items-center rounded-full px-3 font-display hover:bg-white/40 sm:px-4 sm:text-lg">Log in</Link>
              <Link to="/register" viewTransition className="btn hidden sm:inline-flex">Sign up</Link>
            </nav>
          )}
        </div>
        {searchOpen && <SearchForm autoFocus className="mx-4 pb-3 md:hidden" />}
      </header>
      {user && (
        <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t-2 border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
          {pagesFor(user).map(({ to, name, Icon }) => (
            <NavLink key={to} to={to} end viewTransition className="flex min-h-15 min-w-0 flex-col items-center justify-center gap-0.5 px-1 text-sm font-semibold text-soft aria-[current=page]:text-teal">
              <Icon className="size-6" aria-hidden="true" />
              <span className="max-w-full truncate">{name}</span>
            </NavLink>
          ))}
        </nav>
      )}
    </>
  );
}
