import { Camera, SmartphoneNfc } from "lucide-react";
import { useEffect, useEffectEvent, useState } from "react";
import { api, ApiError, type User } from "../../lib/api";
import { hasCamera, isPhone } from "../../lib/device";
import { nfcProblem } from "../../lib/nfc";
import { queryClient } from "../../lib/queries";
import { useBoxCodes } from "../../lib/useBoxCodes";
import { useDialog } from "../../lib/useDialog";
import BoxScanner from "../BoxScanner";
import Mod from "../Mod";
import { Choice, OnYourPhone, Panel, Title } from "./parts";

// Chrome on Android can read a card by itself.
declare global {
  interface Window {
    NDEFReader?: new () => {
      scan: (options: { signal: AbortSignal }) => Promise<void>;
      onreading: ((event: { serialNumber: string }) => void) | null;
      onreadingerror: (() => void) | null;
    };
  }
}

const canRead = () => Boolean(window.NDEFReader);

export default function LinkCard({ user, onClose }: { user: User; onClose: () => void }) {
  const [cardsBefore] = useState(user.cards.length);
  const [problem, setProblem] = useState("");
  const [reading, setReading] = useState<AbortController | null>(null);
  const [camera, setCamera] = useState(false);
  const { linkCard } = useBoxCodes();
  const dialog = useDialog();

  useEffect(() => () => reading?.abort(), [reading]);

  // Also when it was linked somewhere else, like on the phone while this page is open on a laptop.
  const isLinked = user.cards.length > cardsBefore;
  const showLinked = useEffectEvent(() => dialog.replace("linked"));
  useEffect(() => {
    if (isLinked && !camera) showLinked();
  }, [isLinked, camera]);

  async function readWithPhone() {
    if (!window.NDEFReader) return setProblem(nfcProblem("missing", navigator.userAgent));
    setProblem("");
    const abort = new AbortController();
    setReading(abort);
    try {
      const reader = new window.NDEFReader();
      reader.onreadingerror = () => setProblem("That card couldn't be read. Hold it still, or tap it on a box instead. Some cards only work there.");
      reader.onreading = ({ serialNumber }) => {
        setReading(null);
        if (user.cards.some((card) => card.number === serialNumber.toUpperCase())) return setProblem("You've already linked this card.");
        api
          .post<{ user: User }>("/me/cards", { cardId: serialNumber })
          .then((result) => queryClient.setQueryData(["me"], result.user))
          .catch((error: unknown) => setProblem(error instanceof ApiError ? error.message : "Something went wrong. Please try again."));
      };
      await reader.scan({ signal: abort.signal });
    } catch (error) {
      setReading(null);
      setProblem(nfcProblem(error instanceof DOMException ? error.name : "", navigator.userAgent));
    }
  }

  if (camera) {
    return (
      <Panel label="Add a card" onClose={onClose}>
        <Title>Scan the code</Title>
        <BoxScanner hint="Tap your card on the box, then point your camera at its screen." busy="Linking your card..." onCode={linkCard} />
        <button type="button" onClick={() => setCamera(false)} className="btn-quiet px-5">Back</button>
      </Panel>
    );
  }
  return (
    <Panel label="Add a card" onClose={onClose}>
      <Mod mood={problem ? "sorry" : reading ? "curious" : "waiting"} standing className="w-40" />
      <Title>{reading ? "Hold your card against your phone" : "Add a card"}</Title>
      <p role="alert" className="font-semibold text-danger empty:hidden">{problem}</p>
      {reading ? (
        <>
          {!problem && <p role="status">Put it on the back, near the top, and keep it there for a second.</p>}
          <button type="button" onClick={() => { setProblem(""); setReading(null); }} className="btn-quiet px-5">Back</button>
        </>
      ) : isPhone || canRead() ? (
        // What works on this phone comes first.
        <div className={`flex w-full gap-5 ${canRead() ? "flex-col" : "flex-col-reverse"}`}>
          <Choice hint="Works on Android phones with NFC, in Chrome.">
            <button type="button" onClick={() => void readWithPhone()} className={`w-full ${canRead() ? "btn" : "btn-quiet"}`}>
              <SmartphoneNfc className="size-5" aria-hidden="true" /> Scan card with phone
            </button>
          </Choice>
          {hasCamera && (
            <Choice hint="Tap your card on a check-in box to get the code.">
              <button type="button" onClick={() => { setProblem(""); setCamera(true); }} className={`w-full ${canRead() ? "btn-quiet" : "btn"}`}>
                <Camera className="size-5" aria-hidden="true" /> Scan the box's code
              </button>
            </Choice>
          )}
        </div>
      ) : (
        <p>Tap your card on any check-in box, then scan the code it shows with your phone.</p>
      )}
      <OnYourPhone dialog="card">No box nearby? Scan this with an Android phone, and it can read the card itself.</OnYourPhone>
    </Panel>
  );
}
