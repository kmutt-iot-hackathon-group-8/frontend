import { useEffect, useEffectEvent, useRef, useState } from "react";
import { loadCodeReader } from "../lib/codeReader";

const LOOK_EVERY_MS = 150;

function describe(error: unknown) {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError") return "The camera is blocked. Allow it for this site in your browser's settings, then try again.";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "No camera found on this device.";
  if (name === "NotReadableError") return "Another app is using the camera. Close it and try again.";
  return "The camera didn't start. Please try again.";
}

type CodeScannerProps = { paused: boolean; onCode: (text: string) => void; onProblem: (problem: string) => void };

// Shows the camera and reads the QR code in front of it. The picture never leaves the phone.
export default function CodeScanner({ paused, onCode, onProblem }: CodeScannerProps) {
  const video = useRef<HTMLVideoElement>(null);
  const [isLive, setIsLive] = useState(false);
  const found = useEffectEvent((text: string) => {
    if (!paused) onCode(text);
  });
  const failed = useEffectEvent((error: unknown) => onProblem(describe(error)));

  useEffect(() => {
    let stopped = false;
    let stream: MediaStream | undefined;
    let timer: number | undefined;

    async function start(node: HTMLVideoElement) {
      const reader = loadCodeReader();
      reader.catch(() => undefined); // handled below, once the camera is on
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 1280 } } });
      if (stopped) return stream.getTracks().forEach((track) => track.stop());
      node.srcObject = stream;
      await node.play();
      const read = await reader;
      const look = async () => {
        const text = node.readyState >= node.HAVE_CURRENT_DATA ? await read(node).catch(() => null) : null;
        if (stopped) return;
        if (text) found(text);
        timer = window.setTimeout(() => void look(), LOOK_EVERY_MS);
      };
      if (stopped) return;
      setIsLive(true);
      await look();
    }

    if (video.current) start(video.current).catch((error: unknown) => !stopped && failed(error));
    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-ink">
      <video ref={video} muted playsInline aria-label="What your camera sees" className="size-full object-cover" />
      {isLive ? (
        <div aria-hidden="true" className="absolute inset-[14%] rounded-3xl border-4 border-white/90" />
      ) : (
        <p className="absolute inset-0 flex items-center justify-center text-white">Starting the camera...</p>
      )}
    </div>
  );
}
