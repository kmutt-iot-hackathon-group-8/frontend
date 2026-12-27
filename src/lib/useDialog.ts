import { useLocation, useNavigate } from "react-router-dom";
import { withDialog, withoutDialog, type DialogName } from "./dialogs";

export function useDialog() {
  const navigate = useNavigate();
  const { search, state } = useLocation();
  return {
    open: (...dialog: [DialogName, Parameters<typeof withDialog>[2]?]) =>
      void navigate({ search: withDialog(search, ...dialog) }, { state: { openedHere: true }, preventScrollReset: true }),
    // The next step of the dialog that's open now. The back button skips the step before.
    replace: (...dialog: [DialogName, Parameters<typeof withDialog>[2]?]) =>
      void navigate({ search: withDialog(search, ...dialog) }, { state: state as unknown, replace: true, preventScrollReset: true }),
    close: () => {
      if ((state as { openedHere?: boolean } | null)?.openedHere) void navigate(-1);
      else void navigate({ search: withoutDialog(search) }, { replace: true, preventScrollReset: true });
    },
  };
}
