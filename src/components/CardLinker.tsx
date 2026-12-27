import { Camera, X } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, ApiError, type User } from "../lib/api";
import { boxCode } from "../lib/paths";
import { queryClient } from "../lib/queries";
import { useTakeClaim } from "../lib/useClaim";
import CodeScanner from "./CodeScanner";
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

const isPhone = window.matchMedia("(pointer: coarse)").matches;
// Browsers only hand out the camera on https too.
const hasCamera = isPhone && Boolean(navigator.mediaDevices);

const describe = (error: unknown) => (error instanceof ApiError ? error.message : "Something went wrong. Please try again.");

export default function CardLinker({ user, onClose }: { user: User; onClose: () => void }) {
  const [cardBefore] = useState(user.cardId);
  const [problem, setProblem] = useState("");
  const [scanning, setScanning] = useState<AbortController | null>(null);
  const [camera, setCamera] = useState(false);
  const navigate = useNavigate();
  const take = useTakeClaim((error) => {
    setProblem(error instanceof ApiError && error.status === 410 ? "That code has run out. Tap your card on the box again for a new one." : describe(error));
    setCamera(false);
  });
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

  function openCamera() {
    setProblem("");
    setCamera(true);
  }

  function readCode(text: string) {
    const code = boxCode(text);
    if (!code) return setProblem("That isn't a code from a check-in box.");
    setProblem("");
    if ("setup" in code) void navigate(`/setup/${code.setup}`);
    else take.mutate(code.claim);
  }

  const byCode = phoneCanHelp && !isPhone && !window.NDEFReader;
  return (
    <Dialog label="Link your card" onClose={onClose}>
      <div className="flex flex-col items-center gap-4 text-center text-lg">
        <button type="button" aria-label="Close" onClick={onClose} className="absolute top-3 right-3 flex size-12 items-center justify-center rounded-full hover:bg-cream">
          <X className="size-6" aria-hidden="true" />
        </button>
        {!camera && <Mod mood={linked ? "happy" : problem ? "sorry" : scanning ? "curious" : "waiting"} standing className="w-40" />}
        {linked ? (
          <>
            <div role="status">
              <h2 className="text-2xl">Card linked!</h2>
              <p className="mt-2">Tap it at the door of any event to check in.</p>
            </div>
            <button type="button" onClick={onClose} className="btn">Done</button>
          </>
        ) : camera ? (
          <>
            <h2 className="px-10 text-2xl">Scan the code</h2>
            <CodeScanner
              paused={take.isPending}
              onCode={readCode}
              onProblem={(text) => {
                setProblem(text);
                setCamera(false);
              }}
            />
            <p role="alert" className="font-semibold text-danger empty:hidden">{problem}</p>
            {!problem && <p role="status">{take.isPending ? "Linking your card..." : "Tap your card on the box, then point your camera at its screen."}</p>}
            <button type="button" onClick={() => { setProblem(""); setCamera(false); }} className="btn-quiet px-5">Back</button>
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
            {!scanning && !window.NDEFReader && <p>Tap your card on any check-in box, then scan the code it shows{isPhone ? "" : " with your phone"}.</p>}
            {!scanning && hasCamera && (
              <button type="button" onClick={openCamera} className={window.NDEFReader ? "btn-quiet w-full" : "btn w-full"}>
                <Camera className="size-5" aria-hidden="true" /> Scan the box's code
              </button>
            )}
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
