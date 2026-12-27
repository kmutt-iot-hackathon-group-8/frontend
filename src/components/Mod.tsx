import { useEffect, useRef, type PointerEvent } from "react";
import type { Mood } from "../mod/drawing";
import { Puppet, type Pose, type Touch } from "../mod/puppet";

export type { Mood } from "../mod/drawing";

const PAT_MS = 400;

type ModProps = {
  mood: Mood;
  pose?: Pose;
  eyesShut?: boolean;
  standing?: boolean; // shows her down to her feet
  className?: string;
};

const stillness = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function Mod({ mood, pose = "card", eyesShut = false, standing = false, className = "" }: ModProps) {
  const holder = useRef<HTMLSpanElement>(null);
  const puppet = useRef<Puppet | null>(null);
  const first = useRef(mood);
  const rub = useRef({ x: 0, at: 0, way: 0, far: 0, turns: 0, petted: -9999, pressed: 0, part: null as Touch | null });

  useEffect(() => {
    const node = holder.current;
    if (!node) return;
    const mod = new Puppet(node, first.current, pose, standing);
    puppet.current = mod;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let last = 0;
    let away = 0;
    const tick = (now: number) => {
      mod.run(last ? (now - last) / 1000 : 0);
      last = now;
      mod.draw();
      frame = requestAnimationFrame(tick);
    };
    const start = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (visible && !calm.matches) frame = requestAnimationFrame(tick);
    };
    let visible = false;
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    });
    const watch = (event: globalThis.PointerEvent) => {
      const box = node.getBoundingClientRect();
      const reach = Math.max(260, box.width);
      const limit = (value: number) => Math.max(-1, Math.min(1, value / reach));
      mod.gaze = { x: limit(event.clientX - box.left - box.width * 0.52), y: limit(event.clientY - box.top - box.height * 0.45) };
      clearTimeout(away);
      away = window.setTimeout(() => { mod.gaze = null; }, 2500);
    };
    seen.observe(node);
    calm.addEventListener("change", start);
    window.addEventListener("pointermove", watch, { passive: true });
    window.addEventListener("pointerdown", watch, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(away);
      seen.disconnect();
      calm.removeEventListener("change", start);
      window.removeEventListener("pointermove", watch);
      window.removeEventListener("pointerdown", watch);
      puppet.current = null;
    };
  }, [pose, standing]);

  useEffect(() => {
    const mod = puppet.current;
    if (!mod) return;
    first.current = mood;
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
    const hand = rub.current;
    const step = event.clientX - hand.x;
    if (!onHead || event.timeStamp - hand.at > 600) Object.assign(hand, { way: 0, far: 0, turns: 0 });
    else {
      if (Math.sign(step) === -hand.way) hand.turns++;
      if (step !== 0) hand.way = Math.sign(step);
      hand.far += Math.abs(step);
    }
    hand.x = event.clientX;
    hand.at = event.timeStamp;
    const pressed = event.buttons > 0;
    if (!onHead || hand.far < 24 || (!pressed && hand.turns === 0) || stillness()) return;
    hand.petted = event.timeStamp;
    puppet.current?.pet((across - 0.52) * 2.6);
  }

  // The part is taken when the press starts, because she moves.
  function press(event: PointerEvent) {
    rub.current.pressed = event.timeStamp;
    rub.current.part = puppet.current?.partAt(event.target as Element, event.clientX, event.clientY) ?? null;
  }

  function touch() {
    const { part, petted, pressed } = rub.current;
    if (!part || performance.now() - petted < 700 || stillness()) return;
    if (part === "head" && performance.now() - pressed > PAT_MS) puppet.current?.pet(0, 1.5);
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

// Mod looking over the edge of whatever comes right below her.
export function PeekingMod({ className = "", ...mod }: ModProps) {
  return (
    <div className={`mx-auto aspect-[488/400] w-56 overflow-x-visible overflow-y-clip ${className}`}>
      <Mod {...mod} className="w-full" />
    </div>
  );
}
