import { useRef, useState, type ReactNode } from "react";
import { ApiError } from "../lib/api";
import { boxCode, type BoxCode } from "../lib/paths";
import CodeScanner from "./CodeScanner";

const TRY_AGAIN_MS = 3000;

type BoxScannerProps = { hint: ReactNode; busy: string; onCode: (code: BoxCode) => Promise<void> };

// The camera, pointed at a box's screen. It stays on after a mistake, so the next code just works.
export default function BoxScanner({ hint, busy, onCode }: BoxScannerProps) {
  const [problem, setProblem] = useState("");
  const [working, setWorking] = useState(false);
  const [cameraProblem, setCameraProblem] = useState("");
  // The code that was just read is still in front of the camera.
  const done = useRef({ text: "", until: 0 });

  async function read(text: string) {
    if (text === done.current.text && Date.now() < done.current.until) return;
    done.current = { text, until: Infinity };
    const code = boxCode(text);
    if (!code) return setProblem("That isn't a code from a check-in box.");
    setProblem("");
    setWorking(true);
    try {
      await onCode(code);
    } catch (error) {
      const isFinal = error instanceof ApiError && error.status >= 400 && error.status < 500;
      if (!isFinal) done.current.until = Date.now() + TRY_AGAIN_MS;
      setProblem(error instanceof ApiError ? error.message : "Something went wrong. Please try again.");
    }
    setWorking(false);
  }

  if (cameraProblem) {
    return (
      <>
        <p role="alert" className="font-semibold text-danger">{cameraProblem}</p>
        <button type="button" onClick={() => setCameraProblem("")} className="btn">Try again</button>
      </>
    );
  }
  return (
    <>
      <CodeScanner onCode={read} onProblem={setCameraProblem} />
      <p role="alert" className="font-semibold text-danger empty:hidden">{problem}</p>
      {!problem && <p role="status" className="text-balance">{working ? busy : hint}</p>}
    </>
  );
}
