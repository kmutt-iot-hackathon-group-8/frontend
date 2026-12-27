import type { ComponentType } from "react";
import { createBrowserRouter } from "react-router-dom";
import { CrashPage, NotFound } from "./components/ErrorPage";
import { Root, WithNavBar } from "./components/Layouts";
import RequireUser from "./components/RequireUser";
import { Loading } from "./components/States";
import EventDetail from "./pages/EventDetail";
import Home from "./pages/Home";
import Login from "./pages/Login";
import { CreatedEvents, RegisteredEvents } from "./pages/MyEvents";
import Register from "./pages/Register";

// Pages that few people open load when they are first visited.
const page = (load: () => Promise<{ default: ComponentType }>) => async () => ({ Component: (await load()).default });

export const router = createBrowserRouter([
  {
    element: <Root />,
    errorElement: <CrashPage />,
    hydrateFallbackElement: <Loading />,
    children: [
      { path: "login", element: <Login /> },
      { path: "register", element: <Register /> },
      { path: "forgot-password", lazy: page(() => import("./pages/ForgotPassword")) },
      { path: "reset-password", lazy: page(() => import("./pages/ResetPassword")) },
      { path: "confirm-email", lazy: page(() => import("./pages/ConfirmEmail")) },
      {
        element: <WithNavBar />,
        children: [
          { index: true, element: <Home /> },
          { path: "event/:id", element: <EventDetail /> },
          { path: "privacy", lazy: page(() => import("./pages/Privacy")) },
          { path: "terms", lazy: page(() => import("./pages/Terms")) },
          {
            element: <RequireUser />,
            children: [
              { path: "event/:id/attendees", lazy: page(() => import("./pages/EventAttendees")) },
              { path: "event/:id/edit", lazy: page(() => import("./pages/EditEvent")) },
              { path: "setup/:token", lazy: page(() => import("./pages/BoxSetup")) },
              { path: "add-event", lazy: page(() => import("./pages/AddEvent")) },
              { path: "created-events", element: <CreatedEvents /> },
              { path: "registered-events", element: <RegisteredEvents /> },
              { path: "profile", lazy: page(() => import("./pages/Profile")) },
            ],
          },
          { path: "*", element: <NotFound /> },
        ],
      },
    ],
  },
]);
