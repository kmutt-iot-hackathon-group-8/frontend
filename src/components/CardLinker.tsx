import { X } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";
import { api, ApiError, type User } from "../lib/api";
import { queryClient } from "../lib/queries";
import Dialog from "./Dialog";
import Mod from "./Mod";

type NfcReader = {
  scan: (options: { signal: AbortSignal }) => Promise<void>;
  onreading: ((event: { serialNumber: string }) => void) | null;
  onreadingerror: (() => void) | null;
};
declare global {
  interface Window {
    NDEFReader?: new () => NfcReader;
  }
}

// Browsers only let a phone read cards on https, so the QR code would lead nowhere without it.
const phoneCanHelp = window.isSecureContext && !["localhost", "127.0.0.1"].includes(location.hostname);

const describe = (error: unknown) => (error instanceof ApiError ? error.message : "Something went wrong. Please try again.");

export default function CardLinker({ user, onClose }: { user: User; onClose: () => void }) {
  const [cardBefore] = useState(user.cardId);
  const [problem, setProblem] = useState("");
  const [scanning, setScanning] = useState<AbortController | null>(null);
  const linked = user.cardId !== null && user.cardId !== cardBefore;

  useEffect(() => () => scanning?.abort(), [scanning]);

  async function scanWithPhone() {
    if (!window.NDEFReader) return;
    setProblem("");
    const abort = new AbortController();
    setScanning(abort);
    try {
      const reader = new window.NDEFReader();
      reader.onreadingerror = () => setProblem("That card couldn't be read. Try holding it still.");
      reader.onreading = ({ serialNumber }) => {
        setScanning(null);
        api
          .put<{ user: User }>("/me/card", { cardId: serialNumber })
          .then((result) => queryClient.setQueryData(["me"], result.user))
          .catch((error: unknown) => setProblem(describe(error)));
      };
      await reader.scan({ signal: abort.signal });
    } catch {
      setScanning(null);
      setProblem("Your phone didn't allow card reading. Turn on NFC and allow it for this site.");
    }
  }

  const byCode = phoneCanHelp && !window.NDEFReader;
  return (
    <Dialog label="Link your card" onClose={onClose}>
      <div className="flex flex-col items-center gap-4 text-center text-lg">
        <button type="button" aria-label="Close" onClick={onClose} className="absolute top-3 right-3 flex size-12 items-center justify-center rounded-full hover:bg-cream">
          <X className="size-6" aria-hidden="true" />
        </button>
        <Mod mood={linked ? "happy" : problem ? "sorry" : scanning ? "curious" : "waiting"} standing className="w-40" />
        {linked ? (
          <>
            <div role="status">
              <h2 className="text-2xl">Card linked!</h2>
              <p className="mt-2">Tap it at the door of any event to check in.</p>
            </div>
            <button type="button" onClick={onClose} className="btn">Done</button>
          </>
        ) : (
          <>
            <h2 className="text-2xl">{scanning ? "Hold your card against your phone" : "Link your card"}</h2>
            <p role="alert" className="font-semibold text-danger empty:hidden">{problem}</p>
            {!scanning && window.NDEFReader && (
              <>
                <button type="button" onClick={() => void scanWithPhone()} className="btn w-full">Use this phone</button>
                <p>Or tap your card on a check-in box and scan the code it shows.</p>
              </>
            )}
            {!scanning && !window.NDEFReader && <p>Tap your card on any check-in box, then scan the code it shows with your phone.</p>}
            {byCode && (
              <div className="flex items-center gap-4 rounded-2xl bg-cream p-4 text-left text-base">
                <QRCodeSVG value={`${location.origin}/profile?link=1`} title="Opens card linking on your phone" bgColor="transparent" fgColor="#4a272b" className="size-24 shrink-0" />
                <p>No box nearby? Scan this with an Android phone, and it can read the card itself.</p>
              </div>
            )}
          </>
        )}
      </div>
    </Dialog>
  );
}
