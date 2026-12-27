import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useUser } from "../lib/queries";
import { Loading, LoadError } from "./States";

export default function RequireUser() {
  const { data: user, error, refetch } = useUser();
  const { pathname, search } = useLocation();
  if (user) return <Outlet />;
  if (error) return <LoadError error={error} onRetry={() => void refetch()} />;
  if (user === undefined) return <Loading />;
  return <Navigate to={`/login?next=${encodeURIComponent(pathname + search)}`} replace />;
}
