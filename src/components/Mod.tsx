import { useEffect, useRef, type PointerEvent } from "react";
import type { Mood } from "../mod/drawing";
import type { Pose, Puppet, Touch } from "../mod/puppet";
import { Rub } from "../mod/reactions";

export type { Mood } from "../mod/drawing";

const PAT_MS = 400;

type ModProps = {
  mood: Mood;
  pose?: Pose;
  eyesShut?: boolean;
  standing?: boolean; // shows her down to her feet
  className?: string;
};

const load = () => import("../mod/puppet");

const stillness = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function Mod({ mood, pose = "card", eyesShut = false, standing = false, className = "" }: ModProps) {
  const holder = useRef<HTMLSpanElement>(null);
  const puppet = useRef<Puppet | null>(null);
  const first = useRef(mood);
  const rub = useRef(new Rub());
  const pressed = useRef({ at: 0, part: null as Touch | null, petted: false });
  const hidden = useRef(eyesShut);

  useEffect(() => {
    const node = holder.current;
    if (!node) return;
    let gone = false;
    let stop = () => {};
    const start = (made: typeof Puppet) => {
      const mod = new made(node, first.current, pose, standing);
      puppet.current = mod;
      mod.hideEyes(hidden.current);
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
      let frame = 0;
      let last = 0;
      let away = 0;
      let lively = 0;
      let visible = false;
      // TODO(techdebt): Mod keeps a slow phone busy while she's on screen
      const tick = (now: number) => {
        frame = requestAnimationFrame(tick);
        // 30 pictures a second is what the box draws. Someone playing with her gets every frame.
        if (last && now >= lively && now - last < 30) return;
        mod.run(last ? (now - last) / 1000 : 0);
        last = now;
        mod.draw();
      };
      const run = () => {
        cancelAnimationFrame(frame);
        last = 0;
        if (visible && !calm.matches) frame = requestAnimationFrame(tick);
      };
      const seen = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        run();
      });
      const watch = (event: globalThis.PointerEvent) => {
        if (!visible) return;
        const box = node.getBoundingClientRect();
        const reach = Math.max(260, box.width);
        const limit = (value: number) => Math.max(-1, Math.min(1, value / reach));
        mod.gaze = { x: limit(event.clientX - box.left - box.width * 0.52), y: limit(event.clientY - box.top - box.height * 0.45) };
        lively = event.timeStamp + 2500;
        clearTimeout(away);
        away = window.setTimeout(() => { mod.gaze = null; }, 2500);
      };
      seen.observe(node);
      calm.addEventListener("change", run);
      window.addEventListener("pointermove", watch, { passive: true });
      window.addEventListener("pointerdown", watch, { passive: true });
      stop = () => {
        cancelAnimationFrame(frame);
        clearTimeout(away);
        seen.disconnect();
        calm.removeEventListener("change", run);
        window.removeEventListener("pointermove", watch);
        window.removeEventListener("pointerdown", watch);
        puppet.current = null;
      };
    };
    void load().then((engine) => { if (!gone) start(engine.Puppet); });
    return () => {
      gone = true;
      stop();
    };
  }, [pose, standing]);

  useEffect(() => {
    first.current = mood;
    hidden.current = eyesShut;
    const mod = puppet.current;
    if (!mod) return;
    mod.feel(mood);
    mod.hideEyes(eyesShut);
    if (stillness()) {
      mod.settle();
      mod.draw();
    }
  }, [mood, eyesShut, pose, standing]);

  // Rubbing her head back and forth, or keeping a finger on it, is a head pat. A click touches the part under it.
  function stroke(event: PointerEvent<HTMLElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const across = (event.clientX - box.left) / box.width;
    const onHead = across > 0.14 && across < 0.9 && (event.clientY - box.top) / box.width < 0.62;
    if (!onHead) return rub.current.stop();
    const isPressed = event.buttons > 0;
    if (!rub.current.move(event.clientX, event.timeStamp, isPressed) || stillness()) return;
    if (isPressed) pressed.current.petted = true;
    puppet.current?.pet((across - 0.52) * 2.6);
  }

  // The part is taken when the press starts, because she moves.
  function press(event: PointerEvent) {
    rub.current.press(event.clientX);
    const part = puppet.current?.partAt(event.target as Element, event.clientX, event.clientY) ?? null;
    pressed.current = { at: event.timeStamp, part, petted: false };
  }

  function touch() {
    const { at, part, petted } = pressed.current;
    if (!part || petted || stillness()) return;
    if (part === "head" && performance.now() - at > PAT_MS) puppet.current?.pet(0, 1.5);
    else puppet.current?.touch(part);
  }

  return (
    <span
      ref={holder}
      aria-hidden="true"
      onPointerMove={stroke}
      onPointerDown={press}
      onClick={touch}
      className={`block cursor-grab touch-pan-y select-none active:cursor-grabbing ${standing ? "aspect-[488/602]" : "aspect-[488/516]"} ${className}`}
    />
  );
}

// Mod looking over the edge of whatever comes right below her. Only that edge cuts her off.
export function PeekingMod({ className = "", ...mod }: ModProps) {
  return (
    <div className={`mx-auto aspect-[488/400] w-56 [clip-path:inset(-25%_-50%_0)] ${className}`}>
      <Mod {...mod} className="w-full" />
    </div>
  );
}
