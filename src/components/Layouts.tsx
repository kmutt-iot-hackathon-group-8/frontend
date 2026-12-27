import { lazy, Suspense } from "react";
import { Outlet, ScrollRestoration, useSearchParams } from "react-router-dom";
import { Toaster } from "sonner";
import { useUser } from "../lib/queries";
import { useLiveUpdates } from "../lib/useLiveUpdates";
import Footer from "./Footer";
import NavBar from "./NavBar";

const OpenDialog = lazy(() => import("./dialogs"));

const toast = {
  toast: "!rounded-2xl !border-2 !border-line !bg-white !font-sans !text-base !text-ink !shadow-none",
  title: "!font-semibold",
  description: "!text-soft",
  success: "!bg-mint",
  error: "!bg-rose",
  actionButton: "!-my-2 !h-11 !rounded-full !bg-teal !px-5 !font-sans !text-base !font-semibold !text-white",
};

export function Root() {
  const { data: user } = useUser();
  useLiveUpdates(user?.id);
  return (
    <>
      <Outlet />
      <ScrollRestoration />
      <Toaster position="top-center" offset={{ top: 96 }} mobileOffset={{ top: 88 }} toastOptions={{ classNames: toast }} />
    </>
  );
}

export function WithNavBar() {
  const { data: user } = useUser();
  const hasDialog = useSearchParams()[0].has("open");
  return (
    <div className={`flex min-h-svh flex-col ${user ? "pb-16 md:pb-0" : ""}`}>
      <NavBar />
      <Outlet />
      <Footer className="pb-6" />
      {hasDialog && user !== undefined && <Suspense><OpenDialog user={user} /></Suspense>}
    </div>
  );
}
