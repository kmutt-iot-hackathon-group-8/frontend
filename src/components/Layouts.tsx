import { Outlet, ScrollRestoration } from "react-router-dom";
import { Toaster } from "sonner";
import { useUser } from "../lib/queries";
import { useLiveUpdates } from "../lib/useLiveUpdates";
import Footer from "./Footer";
import NavBar from "./NavBar";

const toast = {
  toast: "!rounded-2xl !border-2 !border-line !bg-white !font-sans !text-base !text-ink !shadow-none",
  title: "!font-semibold",
  description: "!text-soft",
  success: "!bg-mint",
  error: "!bg-rose",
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
  return (
    <div className={`flex min-h-svh flex-col ${user ? "pb-16 md:pb-0" : ""}`}>
      <NavBar />
      <Outlet />
      <Footer className="pb-6" />
    </div>
  );
}
