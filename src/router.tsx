import type { ComponentType } from "react";
import { createBrowserRouter } from "react-router-dom";
import { CrashPage, NotFound } from "./components/ErrorPage";
import { Root, WithNavBar } from "./components/Layouts";
import RequireUser from "./components/RequireUser";
import { Loading } from "./components/States";
import Home from "./pages/Home";

// Pages that few people open load when they are first visited.
const page = (load: () => Promise<{ default: ComponentType }>) => async () => ({ Component: (await load()).default });

const named = (load: () => Promise<ComponentType>) => async () => ({ Component: await load() });

export const router = createBrowserRouter([
  {
    element: <Root />,
    errorElement: <CrashPage />,
    hydrateFallbackElement: <Loading />,
    children: [
      { path: "login", lazy: page(() => import("./pages/Login")) },
      { path: "register", lazy: page(() => import("./pages/Register")) },
      { path: "forgot-password", lazy: page(() => import("./pages/ForgotPassword")) },
      { path: "reset-password", lazy: page(() => import("./pages/ResetPassword")) },
      { path: "confirm-email", lazy: page(() => import("./pages/ConfirmEmail")) },
      {
        element: <WithNavBar />,
        children: [
          { index: true, element: <Home /> },
          { path: "event/:id", lazy: page(() => import("./pages/EventDetail")) },
          { path: "card/:code", lazy: page(() => import("./pages/CardLink")) },
          { path: "privacy", lazy: page(() => import("./pages/Privacy")) },
          { path: "terms", lazy: page(() => import("./pages/Terms")) },
          {
            element: <RequireUser />,
            children: [
              { path: "event/:id/attendees", lazy: page(() => import("./pages/EventAttendees")) },
              { path: "event/:id/edit", lazy: page(() => import("./pages/EditEvent")) },
              { path: "setup/:token", lazy: page(() => import("./pages/BoxSetup")) },
              { path: "add-event", lazy: page(() => import("./pages/AddEvent")) },
              { path: "created-events", lazy: named(async () => (await import("./pages/MyEvents")).CreatedEvents) },
              { path: "registered-events", lazy: named(async () => (await import("./pages/MyEvents")).RegisteredEvents) },
              { path: "profile", lazy: page(() => import("./pages/Profile")) },
            ],
          },
          { path: "*", element: <NotFound /> },
        ],
      },
    ],
  },
]);
