import { useEffect, useRef, useState, type PointerEvent } from "react";
import CardArt from "./CardArt";
import Mod, { type Mood } from "./Mod";

type Stage = "ready" | "checking" | "in" | "again";
type Look = { mood: Mood; color: string; heading: string; detail: string };
type Offset = { x: number; y: number };

const RESULT_MS = 3600;

const CONFETTI = ["#f7ab9f", "#ffd675", "#8fd8c4", "#a9cbf0", "#f7ab9f", "#ffd675", "#8fd8c4", "#a9cbf0", "#f7ab9f", "#ffd675"];

function lookOf(stage: Stage, event: string): Look {
  switch (stage) {
    case "checking":
      return { mood: "curious", color: "#ffe9b9", heading: "Checking...", detail: "" };
    case "in":
      return { mood: "happy", color: "#a8e6cb", heading: "Welcome, Mali!", detail: "You're checked in" };
    case "again":
      return { mood: "wink", color: "#c4dcf6", heading: "Hi again, Mali!", detail: "You're already in" };
    default:
      return { mood: "waiting", color: "#fff1e3", heading: "Tap your card", detail: event };
  }
}

// Mod at the door with the box, and a card to try on it. It answers the way the real one does.
export default function DoorDemo({ event }: { event: string }) {
  const [stage, setStage] = useState<Stage>("ready");
  const [before, setBefore] = useState("#fff1e3");
  const [checkedIn, setCheckedIn] = useState(false);
  const [moved, setMoved] = useState<Offset | null>(null);
  const [held, setHeld] = useState(false);
  const start = useRef<Offset>({ x: 0, y: 0 });
  const timers = useRef<number[]>([]);
  const reader = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLButtonElement>(null);
  const look = lookOf(stage, event);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  function show(last: Look, next: Stage) {
    setBefore(last.color);
    setStage(next);
  }

  function tap() {
    if (stage === "checking" || !reader.current || !card.current) return;
    const target = reader.current.getBoundingClientRect();
    const place = card.current.getBoundingClientRect();
    const at = moved ?? { x: 0, y: 0 };
    setMoved({
      x: at.x + target.left + target.width / 2 - (place.left + place.width / 2),
      y: at.y + target.top + target.height / 2 - (place.top + place.height / 2),
    });
    timers.current.forEach(clearTimeout);
    show(look, "checking");
    const answer = checkedIn ? "again" : "in";
    timers.current = [
      window.setTimeout(() => {
        show(lookOf("checking", event), answer);
        setCheckedIn(true);
      }, 700),
      window.setTimeout(() => setMoved(null), 900),
      window.setTimeout(() => show(lookOf(answer, event), "ready"), 700 + RESULT_MS),
    ];
  }

  function lift(pointer: PointerEvent<HTMLButtonElement>) {
    if (stage === "checking") return;
    pointer.currentTarget.setPointerCapture(pointer.pointerId);
    start.current = { x: pointer.clientX, y: pointer.clientY };
    setHeld(true);
  }

  function carry(pointer: PointerEvent<HTMLButtonElement>) {
    if (held) setMoved({ x: pointer.clientX - start.current.x, y: pointer.clientY - start.current.y });
  }

  function drop(pointer: PointerEvent<HTMLButtonElement>) {
    if (!held || !reader.current) return;
    setHeld(false);
    const far = Math.hypot(pointer.clientX - start.current.x, pointer.clientY - start.current.y) > 8;
    // A plain press goes on to onClick.
    if (!far) return setMoved(null);
    const box = reader.current.parentElement?.getBoundingClientRect();
    const place = pointer.currentTarget.getBoundingClientRect();
    if (box && place.left < box.right && place.right > box.left && place.top < box.bottom && place.bottom > box.top) tap();
    else setMoved(null);
  }

  return (
    <div className="relative h-84 sm:h-128">
      <Mod mood={look.mood} pose="wave" className="absolute bottom-20 left-[-5%] w-[60%] max-w-90 sm:bottom-24 sm:left-0" />
      <div className="absolute right-0 bottom-14 z-20 w-[45%] max-w-60 rounded-3xl border-2 border-line bg-white p-2 sm:bottom-16 sm:p-3">
        <div className="relative isolate flex aspect-4/3 flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-line px-1.5 text-center sm:px-2" style={{ background: before }}>
          <span key={stage} aria-hidden="true" className="absolute inset-0 -z-10 animate-flood" style={{ background: look.color }} />
          <p role="status">
            <span className="block font-display leading-tight min-[22rem]:text-lg sm:text-xl">{look.heading}</span>
            <span className="mt-1 line-clamp-2 text-sm leading-tight wrap-anywhere max-[22rem]:line-clamp-1 text-soft sm:text-base">{look.detail}</span>
          </p>
        </div>
        <div ref={reader} className="flex h-9 items-end justify-center pb-1 text-teal sm:h-12 sm:pb-2">
          <svg viewBox="0 0 48 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true" className="h-5 sm:h-6">
            <path d="M18 20a8 8 0 0 1 12 0M12 14a16 16 0 0 1 24 0M6 8a24 24 0 0 1 36 0" />
          </svg>
        </div>
        {stage === "in" &&
          CONFETTI.map((color, index) => (
            <span
              key={index}
              aria-hidden="true"
              className="absolute top-1/4 left-1/2 h-3 w-2 animate-confetti rounded-xs motion-reduce:hidden"
              style={{ background: color, "--x": `${(index - 4.5) * 34}px`, "--y": `${-120 - ((index * 53) % 90)}px`, "--turn": `${index * 97}deg` } as React.CSSProperties}
            />
          ))}
      </div>
      <button
        ref={card}
        type="button"
        aria-label="Tap Mali's card on the box"
        onPointerDown={lift}
        onPointerMove={carry}
        onPointerUp={drop}
        onPointerCancel={() => { setHeld(false); setMoved(null); }}
        onClick={tap}
        style={moved ? { transform: `translate(${moved.x}px, ${moved.y}px) rotate(-4deg)` } : undefined}
        className={`absolute bottom-3 left-[12%] z-30 w-30 cursor-grab touch-none rounded-xl active:cursor-grabbing sm:bottom-4 sm:left-[30%] sm:w-34 ${held ? "" : "transition-transform duration-300 ease-out"} ${moved ? "" : "-rotate-6 hover:-translate-y-1"}`}
      >
        <CardArt name="Tap me" note="Mali" />
      </button>
    </div>
  );
}
