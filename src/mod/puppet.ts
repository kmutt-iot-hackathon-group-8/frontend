import { blends, both, brows, drop, eye, eyes, EYES, LASH, mod, moods, n, shut, spiral, TEARS, vein, welling, type Mood } from "./drawing";
import { HEAD_TAPS, shuffled, type Reaction } from "./reactions";

export type Pose = "card" | "wave";
export type Touch = "head" | "eye" | "nose" | "cheek" | "ahoge" | "antL" | "antR" | "cords" | "hand" | "belly" | "feet" | "tail";

const STEP = 1 / 120;
const TURN = Math.PI * 2;
const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const ease = (value: number) => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};
const numbers = (paths: string[]) => (paths.join(" ").match(/-?[\d.]+/g) ?? []).map(Number);
const curve = (v: number[]) => `M${n(v[0])} ${n(v[1])}C${v.slice(2).map(n).join(" ")}`;
const about = (x: number, y: number, change: string) => `translate(${x} ${y}) ${change} translate(${-x} ${-y})`;

// A value that glides to where it should be, some with a bounce.
class Spring {
  speed = 0;
  goal: number;
  value: number;
  private stiff: number;
  private damp: number;
  constructor(value: number, stiff: number, damp: number) {
    this.value = this.goal = value;
    this.stiff = stiff;
    this.damp = damp;
  }
  step() {
    this.speed += ((this.goal - this.value) * this.stiff - this.speed * this.damp) * STEP;
    this.value += this.speed * STEP;
  }
  settle() {
    this.value = this.goal;
    this.speed = 0;
  }
}

const fists = new Set<Mood>(["asleep", "sleepy", "sorry", "crying", "pout", "angry", "shy", "petted"]);
const armAt: Record<Mood, number> = {
  waiting: 34, curious: 50, happy: -10, wink: -6, sorry: 60, asleep: 74, laughing: 22, sparkle: -8,
  surprised: -14, shy: 42, smug: 62, pout: 66, angry: 22, crying: 34, sleepy: 72, dizzy: 58, petted: 58,
};

const star = (x: number, y: number, size: number, color: string, turn: number, opacity: number) =>
  `<path transform="translate(${n(x)} ${n(y)}) rotate(${n(turn)}) scale(${(size / 10).toFixed(2)})" d="M0 -10C1.6 -3 3 -1.6 10 0C3 1.6 1.6 3 0 10C-1.6 3 -3 1.6 -10 0C-3 -1.6 -1.6 -3 0 -10Z" fill="${color}" opacity="${opacity.toFixed(2)}"/>`;
const heart = (x: number, y: number, size: number, turn: number, opacity: number) =>
  `<path transform="translate(${n(x)} ${n(y)}) rotate(${n(turn)}) scale(${size.toFixed(2)})" d="M0 9C-13 0 -11 -10 -5 -10C-2 -10 0 -8 0 -5C0 -8 2 -10 5 -10C11 -10 13 0 0 9Z" fill="#f48a94" stroke="#fffdfa" stroke-width="1.6" opacity="${opacity.toFixed(2)}"/>`;
const zed = (x: number, y: number, size: number, opacity: number) =>
  `<path transform="translate(${n(x)} ${n(y)}) scale(${size.toFixed(2)}) rotate(-8)" d="M-9 -10H8L-8 9H10" fill="none" stroke="#a99bc4" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity.toFixed(2)}"/>`;

const PARTS = ["root", "head", "face", "under", "eyes", "mouth", "brow", "browOver", "fringe", "lockL", "lockR", "ahoge", "antL", "antR", "extra", "tail", "cords", "fx"] as const;
type Part = (typeof PARTS)[number];

export class Puppet {
  // Where she looks, from -1 to 1 each way. null lets her eyes wander.
  gaze: { x: number; y: number } | null = null;
  private mood: Mood = "waiting";
  private shown: Mood = "waiting";
  private back: Mood | null = null; // the mood to return to after a touch
  private plan: Reaction[] = []; // the moods still to come before that
  private touches: number[] = [];
  private tappedAt = -9;
  private nextHeadTap = shuffled(HEAD_TAPS);
  private nextCheek = shuffled<Reaction>([["shy", 2.2], ["pout", 1.8]]);
  private time = 0;
  private moodAt = 0;
  private blinkAt = -9;
  private nextBlink = 1.4;
  private nextTrick = 3;
  private hello: number;
  private returnAt = 0;
  private hand = { x: 0, press: 0 }; // where the hand strokes her head, and how hard
  private hidingEyes = false;
  private drawn: Partial<Record<Part, string>> = {};
  private readonly pose: Pose;
  private readonly el = {} as Record<Part, SVGGElement>;
  private readonly arms: Element[];
  private readonly open: SVGGElement | null;
  private readonly fist: SVGGElement | null;
  private readonly brows: Spring[];
  private readonly s = {
    tilt: new Spring(-4, 70, 11), turn: new Spring(0, 60, 13), nod: new Spring(0, 60, 12), x: new Spring(0, 60, 12), y: new Spring(0, 150, 13),
    squash: new Spring(0, 260, 15), lean: new Spring(0, 50, 10), arm: new Spring(34, 75, 11), lid: new Spring(-0.1, 260, 32), low: new Spring(0, 200, 24),
    slant: new Spring(0, 200, 24), iris: new Spring(1, 260, 22), lookX: new Spring(0, 220, 28), lookY: new Spring(0, 220, 28),
    ahoge: new Spring(0, 90, 5), antL: new Spring(0, 120, 6), antR: new Spring(0, 105, 5.5), lockL: new Spring(0, 60, 6), lockR: new Spring(0, 54, 6),
    fringe: new Spring(0, 80, 8), tail: new Spring(0, 46, 4.5), cords: new Spring(0, 52, 3.6),
  };

  constructor(holder: Element, mood: Mood, pose: Pose, standing: boolean) {
    if (!document.getElementById("mod-blends")) {
      const shared = document.createElement("div");
      shared.id = "mod-blends";
      shared.innerHTML = blends;
      document.body.append(shared);
    }
    this.pose = pose;
    this.mood = this.shown = mood;
    this.hello = pose === "wave" && (mood === "waiting" || mood === "curious") ? 2 : 0;
    holder.innerHTML = mod(mood, { ground: false });
    const svg = holder.firstElementChild as SVGSVGElement;
    svg.setAttribute("width", "100%");
    svg.setAttribute("height", "100%");
    svg.style.overflow = "visible";
    if (standing) svg.setAttribute("viewBox", "-48 -2 488 602");
    const wrap = (name: string) => {
      const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
      group.setAttribute("class", name);
      return group;
    };
    const root = wrap("root");
    root.append(...svg.childNodes);
    svg.append(root, wrap("fx"));
    for (const part of PARTS) this.el[part] = svg.querySelector(`.${part}`) as SVGGElement;
    this.arms = [...svg.querySelectorAll(".arm")];
    if (pose === "wave") {
      const inner = (hand: "wave" | "fist") => {
        const other = document.createElement("div");
        other.innerHTML = mod(mood, { hand, ground: false });
        return other.querySelectorAll(".arm")[1].innerHTML;
      };
      this.arms[1].innerHTML = `<g class="open">${inner("wave")}</g><g class="fist">${inner("fist")}</g>`;
    }
    this.open = svg.querySelector(".open");
    this.fist = svg.querySelector(".fist");
    this.brows = numbers(moods[mood].brows).map((value) => new Spring(value, 170, 21));
    this.aim();
    this.settle();
    this.draw();
  }

  feel(mood: Mood) {
    if (this.back !== null) {
      this.back = mood;
      return;
    }
    if (mood !== this.mood) this.change(mood);
  }

  hideEyes(hidden: boolean) {
    this.hidingEyes = hidden;
  }

  // What's under the pointer. x and y are where it is on the page.
  partAt(target: Element, x: number, y: number): Touch | null {
    if (target.closest(".tail")) return "tail";
    if (target.closest(".antL")) return "antL";
    if (target.closest(".antR")) return "antR";
    if (target.closest(".ahoge")) return "ahoge";
    if (target.closest(".cords")) return "cords";
    if (target.closest(".arm")) return "hand";
    const inside = (group: SVGGElement) => new DOMPoint(x, y).matrixTransform(group.getScreenCTM()?.inverse());
    if (target.closest(".head")) {
      const at = inside(this.el.head);
      const near = (cx: number, cy: number, reach: number) => Math.hypot(at.x - cx, at.y - cy) < reach;
      if (near(209, 272, 19)) return "nose";
      if (near(130, 298, 28) || near(288, 298, 28)) return "cheek";
      if (near(149, 250, 32) || near(269, 250, 32)) return "eye";
      return "head";
    }
    if (target.closest(".body")) {
      const at = inside(this.el.cords);
      if (Math.min(Math.hypot(at.x - 191, at.y - 414), Math.hypot(at.x - 227, at.y - 423)) < 18) return "cords";
    }
    if (target.closest(".body")) return inside(this.el.root).y > 520 ? "feet" : "belly";
    return null;
  }

  touch(part: Touch) {
    const { s, time: t } = this;
    this.touches = [...this.touches.filter((at) => t - at < 4), t];
    if (this.touches.length > 6) {
      this.touches = [];
      return this.react(["dizzy", 2.4]);
    }
    if (this.mood === "asleep" || this.mood === "sleepy") return this.react(["surprised", 1]);
    switch (part) {
      case "tail":
        s.tail.speed += 700;
        return this.react(["surprised", 0.7], ["angry", 1.5]);
      case "hand":
        // High five.
        s.arm.speed -= 620;
        return this.react(["sparkle", 1.6]);
      case "antL":
        s.antL.speed += 620;
        return this.react(["wink", 1.1]);
      case "antR":
        s.antR.speed -= 620;
        return this.react(["wink", 1.1]);
      case "ahoge":
        s.ahoge.speed += 900;
        return this.react(["curious", 1.5]);
      case "nose": return this.react(["surprised", 0.6], ["shy", 1.6]);
      case "cheek": return this.react(this.nextCheek());
      case "eye": return this.react(["crying", 1.8]);
      case "cords":
        s.cords.speed += 420;
        return this.react(["curious", 1.2]);
      case "feet":
        s.y.speed -= 420;
        return this.react(["happy", 1.4]);
      case "belly":
        // Ticklish.
        s.lean.speed += 60;
        s.squash.speed -= 1.2;
        return this.react(["laughing", 1.6]);
      case "head":
        s.ahoge.speed += 620;
        s.nod.speed += 16;
        // Quick taps leave each face time to be seen.
        if (t - this.tappedAt < 0.7) return;
        this.tappedAt = t;
        return this.react(this.nextHeadTap());
    }
  }

  // Goes through these moods, then back to the one she was in.
  private react(...plan: Reaction[]) {
    this.back ??= this.mood;
    this.plan = plan.slice(1);
    this.returnAt = this.time + plan[0][1];
    this.change(plan[0][0]);
  }

  // A head pat, called for every stroke. x: -1 to 1 across her head.
  pet(x: number, seconds = 0.9) {
    this.hand.x = x;
    this.hand.press = 1;
    this.returnAt = this.time + seconds;
    if (this.mood === "petted") return;
    this.plan = [];
    this.back ??= this.mood;
    this.change("petted");
  }

  run(seconds: number) {
    for (let left = Math.round(Math.min(seconds, 0.1) / STEP); left > 0; left--) this.step();
  }

  // The still picture, for people who asked for less motion.
  settle() {
    for (const spring of [...Object.values(this.s), ...this.brows]) spring.settle();
    this.shown = this.mood;
    this.moodAt = this.time - 1;
    this.blinkAt = -9;
    this.drawn = {};
  }

  private change(mood: Mood) {
    this.mood = mood;
    this.moodAt = this.time;
    this.hello = 0;
    this.nextTrick = this.time + 4;
    this.nextBlink = this.time + (mood === "surprised" || mood === "sparkle" ? 4 : 1.4);
    // The new face appears behind a blink.
    if (mood === "surprised") this.shown = mood;
    else this.blinkAt = this.time;
    this.s.squash.speed += mood === "surprised" ? -2.6 : -0.5;
    if (mood === "surprised") this.s.y.speed -= 420;
    if (mood === "sparkle" || mood === "happy") this.s.y.speed -= 260;
    numbers(moods[mood].brows).forEach((value, index) => { this.brows[index].goal = value; });
  }

  private blink() {
    const frame = (this.time - this.blinkAt) * 24;
    if (frame < 0 || frame > 6) return 0;
    return frame < 2 ? frame / 2 : frame < 3 ? 1 : 1 - (frame - 3) / 3;
  }

  // Small things she does on her own while nothing happens.
  private trick() {
    const { s } = this;
    const pick = Math.floor(Math.random() * 5);
    if (pick === 0) s.antL.speed += 330;
    if (pick === 1) s.antR.speed -= 330;
    if (pick === 2) s.y.speed -= 230;
    if (pick === 3) { s.ahoge.speed += 380; s.antL.speed += 150; }
    if (pick === 4) this.blinkAt = this.time + 0.32; // two quick blinks
    if (pick === 4) s.tilt.speed += this.mood === "curious" ? -60 : 60;
    this.nextTrick = this.time + 2.6 + Math.random() * 3.4;
  }

  private aim() {
    const { s, time: t, mood } = this;
    const since = t - this.moodAt;
    const resting = mood === "asleep" || mood === "sleepy";
    const breath = Math.sin((t / (resting ? 4.4 : 3.2)) * TURN);
    let y = breath * (mood === "asleep" ? 3.4 : 1.8);
    let x = Math.sin(t * 0.7) * 1.8;
    let tilt = moods[mood].tilt + Math.sin(t * 0.9) * 1.5 + Math.sin(t * 0.37);
    let arm = armAt[mood] + Math.sin(t * 1.3) * 1.8;
    let wag = Math.sin(t * 1.7) * 6;
    let nod = 0;
    let turn = 0;
    let lift = 0;
    switch (mood) {
      case "sleepy": {
        // Her head sinks bit by bit, then she catches herself.
        const dip = (since % 2.6) / 2.6;
        const sunk = dip < 0.84 ? ease(dip / 0.84) : 1 - ease((dip - 0.84) / 0.16);
        y += sunk * 12; tilt += sunk * 5; nod = 0.4 + sunk * 0.6; lift = -8;
        break;
      }
      case "asleep": nod = 0.8; wag = breath * 3; lift = -12; break;
      case "curious": tilt += Math.sin(t * 1.1) * 5; x += Math.sin(t * 1.1) * 5; lift = 8; break;
      case "waiting": if (since < 1.2) nod = Math.sin(clamp(since / 1.2) * Math.PI) * 0.9; y -= Math.max(0, Math.sin(t * 1.9)) * 2; break;
      case "surprised": x += Math.sin(t * 60) * Math.max(0, 1 - since) * 1.5; lift = 16; wag = 14; nod = -0.5; break;
      case "shy": x -= 6; y += 5; turn = -0.8 + Math.max(0, Math.sin(since * 2.2)) * 0.7; nod = 0.4; wag = Math.sin(t * 5) * 7; lift = -10; break;
      case "sorry": y += 7; nod = 0.5; tilt += Math.sin(t * 1.6) * 2; lift = -16; wag = -8; break;
      case "crying": y += Math.abs(Math.sin(since * 7.5)) * -3 + 5; x += Math.sin(since * 15) * 1.2; tilt += Math.sin(since * 3.4) * 5; lift = -16; break;
      case "pout": turn = 0.8 - ease((since - 1.4) / 0.5) * 1.3; wag = Math.sin(t * 7) * 6; lift = -5; break;
      case "angry": y += Math.sin(t * 34) * 0.9; arm += Math.sin(t * 24) * 3; wag = Math.sin(t * 13) * 9; lift = 12; break;
      case "dizzy": x += Math.sin(since * 3.4) * 9; tilt += Math.cos(since * 3.4) * 9; y += Math.sin(since * 6.8) * 3; lift = -8; break;
      case "sparkle": y -= Math.abs(Math.sin(since * 6)) * 6; wag = Math.sin(t * 14) * 13; lift = 12; break;
      case "happy": {
        // Big hops at first, then a happy sway.
        const joy = 0.3 + 0.7 * Math.exp(-since * 0.5);
        y -= Math.abs(Math.sin(since * 5.2)) * 13 * joy; tilt += Math.sin(since * 2.6) * 6; arm += Math.sin(since * 10.4) * 14 * clamp(joy * 1.4); wag = Math.sin(t * 11) * 14; lift = 8;
        break;
      }
      case "laughing": y += Math.sin(since * 26) * 2 * Math.exp(-since * 0.35); tilt += Math.sin(since * 4) * 4; wag = Math.sin(t * 10) * 11; break;
      case "smug": y -= 4 * ease(since / 0.6); nod = -0.4; turn = -0.3; wag = Math.sin(t * 2.4) * 12; lift = 6; break;
      case "petted":
        // She pushes her head up into the hand and sways along with it.
        this.hand.press *= 0.998;
        tilt += this.hand.x * 8; x += this.hand.x * 7; y += 7 + Math.sin(t * 7) * 1.5; nod = 0.4;
        lift = -26; wag = Math.sin(t * 13) * 15;
        break;
      case "wink": if (since < 2) arm += Math.sin(since * 9) * 12; wag = Math.sin(t * 6) * 9; break;
    }
    if (this.hello > 0 && t < this.hello) { arm = -8 + Math.sin(t * 10) * 13; tilt += Math.sin(t * 5) * 3; wag = Math.sin(t * 9) * 11; }
    if (this.pose === "card") arm = arm * 0.16 - 2;
    if (this.gaze && !resting && mood !== "petted") { turn = turn * 0.4 + this.gaze.x * 0.9; nod = nod * 0.6 + this.gaze.y * 0.8; tilt += this.gaze.x * 3; }

    // Her body leans into the tilt, so the head never leaves the shoulders.
    s.tilt.goal = tilt * 0.72; s.lean.goal = tilt * 0.28 + x * 0.12; s.y.goal = y; s.x.goal = x; s.turn.goal = turn; s.nod.goal = nod; s.arm.goal = arm;
    const own = moods[this.shown].eyes;
    const look = typeof own === "object" ? own : {};
    s.lid.goal = look.lid ?? 0; s.iris.goal = look.iris ?? 1; s.slant.goal = look.slant ?? 0; s.low.goal = look.low ?? 0;
    // The eyes jump first and the head follows. Small darts keep her alive.
    const dart = Math.floor(t / 1.35);
    const wander = this.gaze ? 0.35 : 1;
    s.lookX.goal = (look.look?.[0] ?? 0) + turn * 4 + (this.gaze?.x ?? 0) * 3 + Math.sin(dart * 12.9) * 1.9 * wander;
    s.lookY.goal = (look.look?.[1] ?? 0) + Math.max(-0.6, nod) * 3 + Math.sin(dart * 78.2) * wander;

    // Loose parts trail behind the head.
    const pull = clamp(-s.tilt.speed * 0.16 - s.x.speed * 0.13 - s.turn.speed * 2.2, -24, 24);
    const bounce = clamp(s.y.speed * 0.1, -18, 18);
    s.ahoge.goal = pull * 1.2 + bounce * 0.9 + (mood === "sorry" || mood === "crying" ? 16 : 0);
    s.antL.goal = pull * 1.6 + bounce * 1.5 + lift;
    s.antR.goal = pull * 1.6 - bounce * 1.5 - lift;
    s.lockL.goal = pull * 0.8 + bounce * 0.6 - s.tilt.value * 0.3;
    s.lockR.goal = pull * 0.8 - bounce * 0.6 - s.tilt.value * 0.3;
    s.fringe.goal = pull * 0.12;
    s.cords.goal = pull * 0.8 - s.lean.value;
    s.tail.goal = wag - s.lean.speed * 0.3 + bounce * 0.4;
  }

  private step() {
    this.time += STEP;
    const { s, time: t, mood } = this;
    if (this.back !== null && t > this.returnAt) {
      const next = this.plan.shift();
      if (next) {
        this.returnAt = t + next[1];
        this.change(next[0]);
      } else {
        const back = this.back;
        this.back = null;
        this.change(back);
      }
    }
    if (this.shown !== mood && (this.blink() >= 0.9 || t - this.moodAt > 0.2)) this.shown = mood;
    if (t > this.blinkAt + 0.3 && t >= this.nextBlink) {
      this.blinkAt = t;
      this.nextBlink = t + 1.6 + Math.random() * 2.8;
    }
    if (t >= this.nextTrick) this.trick();
    this.aim();
    for (const spring of Object.values(s)) spring.step();
    for (const spring of this.brows) spring.step();
  }

  private fill(part: Part, key: string, drawing: () => string) {
    if (this.drawn[part] === key) return;
    this.drawn[part] = key;
    this.el[part].innerHTML = drawing();
  }

  draw() {
    const { s, el, time: t, mood, shown } = this;
    const since = t - this.moodAt;
    const set = (part: Part, change: string) => el[part].setAttribute("transform", change);
    const breath = Math.sin((t / 3.2) * TURN) * 0.007;
    set("root", about(209, 590, `translate(${n(s.x.value)} ${n(s.y.value * 0.85)}) rotate(${s.lean.value.toFixed(2)}) scale(${(1 - s.squash.value * 0.5).toFixed(4)} ${(1 + s.squash.value + breath).toFixed(4)})`));
    set("head", `translate(208 ${n(375 + clamp(s.y.value * 0.25, -4, 4) + s.nod.value * 2)}) rotate(${s.tilt.value.toFixed(2)}) scale(1.02) translate(-208 -385)`);
    const face = `translate(${n(s.turn.value * 7)} ${n(s.nod.value * 5)})`;
    set("face", face);
    set("browOver", face);
    set("fringe", about(209, 92, `translate(${n(s.turn.value * 2.4)} ${n(s.nod.value * 2)}) skewX(${clamp(-s.fringe.value, -2.5, 2.5).toFixed(2)})`));
    set("lockL", about(98, 256, `rotate(${clamp(s.lockL.value, -9, 9).toFixed(2)})`));
    set("lockR", about(320, 256, `rotate(${clamp(s.lockR.value, -9, 9).toFixed(2)})`));
    set("ahoge", about(222, 106, `rotate(${s.ahoge.value.toFixed(2)})`));
    set("antL", about(135, 72, `rotate(${s.antL.value.toFixed(2)})`));
    set("antR", about(281, 72, `rotate(${s.antR.value.toFixed(2)})`));
    set("tail", about(108, 468, `rotate(${s.tail.value.toFixed(2)})`));
    set("cords", about(209, 366, `rotate(${s.cords.value.toFixed(2)})`));
    for (const arm of this.arms) arm.setAttribute("transform", about(258, 388, `rotate(${s.arm.value.toFixed(2)})`));
    if (this.open && this.fist) {
      this.open.style.display = fists.has(shown) ? "none" : "";
      this.fist.style.display = fists.has(shown) ? "" : "none";
    }

    this.drawEyes(shown, t);
    this.fill("mouth", shown, () => `<g transform="translate(0 12)">${moods[shown].mouth}</g>`);
    const pop = since < 0.12 ? 1 - since * 4 : 1 + 0.16 * Math.exp(-(since - 0.12) * 9) * Math.sin((since - 0.12) * 26);
    set("mouth", about(209, 300, `scale(${(1 + (1 - pop) * 0.18).toFixed(3)} ${pop.toFixed(3)})`));
    const line = this.brows.map((spring) => spring.value);
    const { browWidth } = moods[mood];
    const paths = [curve(line.slice(0, 8)), curve(line.slice(8))] as const;
    const key = paths.join() + String(browWidth);
    this.fill("brow", key, () => brows(...paths, browWidth, browWidth ? LASH : undefined));
    this.fill("browOver", key, () => el.brow.innerHTML);

    if (shown === "crying") {
      // Each eye fills up, lets one drop go, and starts filling again.
      el.under.innerHTML = TEARS.map(([x, y], index) => {
        const part = (since * 0.9 + 0.55 + index * 0.5) % 1;
        const roll = clamp(part / 0.5);
        const way = roll ** 1.5;
        const falling = roll < 1 ? `<g transform="translate(${n((index ? -5 : 5) * way)} ${n(way * 48)})" opacity="${clamp((1 - roll) * 4).toFixed(2)}">${welling(x, y, 1 - roll * 0.35)}</g>` : "";
        return falling + (part > 0.36 ? welling(x, y, ease((part - 0.36) / 0.64) * 1.5 - 0.5) : "");
      }).join("");
      this.drawn.under = "crying";
    } else this.fill("under", shown, () => moods[shown].under ?? "");
    if (mood === "angry") el.extra.innerHTML = `<g transform="${about(296, 168, `scale(${(1 + 0.16 * Math.sin(t * 13)).toFixed(3)})`)}"><g transform="translate(-168 -80) scale(1.5)">${vein}</g></g>`;
    else if (mood === "dizzy" || mood === "sorry") el.extra.innerHTML = `<g transform="translate(0 ${n(ease(since / 1.6) * 16)})" opacity="${clamp(since * 4).toFixed(2)}">${drop}</g>`;
    else el.extra.replaceChildren();
    el.fx.innerHTML = this.effects(t, since);
  }

  private drawEyes(shown: Mood, t: number) {
    const { s } = this;
    if (this.hidingEyes) {
      // She can't help peeking now and then.
      const turn = t % 4.5;
      const peeking = turn > 3.6 && turn < 4.2;
      this.fill("eyes", `hidden${peeking}`, () => (peeking ? eye(EYES[0], -1, { lid: 0.45, look: [4, 3] }) + shut([EYES[1][0], 252], 1, -1) : both(-1, 4)));
      return;
    }
    const own = moods[shown].eyes;
    const blink = this.blink();
    if (typeof own === "object") {
      const values = [blink, s.lid.value, s.lookX.value, s.lookY.value, s.iris.value, s.slant.value, s.low.value];
      this.fill("eyes", shown + values.map((value, index) => value.toFixed(index === 2 || index === 3 ? 1 : 2)).join(), () =>
        blink >= 0.8
          ? both(-1, 4)
          : eyes({ ...own, look: [s.lookX.value, s.lookY.value], iris: s.iris.value, slant: s.slant.value, low: Math.max(0, s.low.value), lid: s.lid.value * (1 - blink) + blink * 0.9 }),
      );
    } else if (shown === "dizzy") {
      this.fill("eyes", `dizzy${t.toFixed(2)}`, () => EYES.map(([x, y], index) => spiral(x, y, t * 260 * (index ? 1 : -1))).join(""));
    } else this.fill("eyes", shown, own);
  }

  // What floats around her: hearts, stars, sleep.
  private effects(t: number, since: number) {
    const { mood } = this;
    if (mood === "asleep") {
      return [0, 1, 2].map((index) => { const p = (t * 0.32 + index / 3) % 1; return zed(330 + p * 60 + Math.sin(p * 7) * 8, 120 - p * 100, 0.6 + p, Math.sin(p * Math.PI)); }).join("");
    }
    if ((mood === "happy" || mood === "laughing") && since < 2.2) {
      return Array.from({ length: 6 }, (_, index) => {
        const p = clamp((since - index * 0.12) / 1.4);
        return heart((index % 2 ? 330 : 62) + Math.sin(p * 5 + index) * 12 + (index - 2.5) * 9, 210 - p * 170 - (index % 3) * 22, 0.7 + (index % 3) * 0.35, Math.sin(p * 6 + index) * 16, Math.sin(p * Math.PI));
      }).join("");
    }
    if (mood === "petted") {
      return [0, 1, 2, 3].map((index) => { const p = (t * 0.55 + index / 4) % 1; return heart((index % 2 ? 338 : 60) + Math.sin(p * 6 + index) * 12, 150 - p * 130, 0.7 + (index % 3) * 0.3, Math.sin(p * 6 + index) * 16, Math.sin(p * Math.PI)); }).join("");
    }
    if (mood === "sparkle" || (mood === "smug" && since < 3)) {
      return Array.from({ length: 6 }, (_, index) => { const p = (t * 0.7 + index * 0.37) % 1, angle = index * 1.05 + 0.4; return star(208 + Math.cos(angle) * 205, 190 + Math.sin(angle) * 175, 8 + 13 * Math.sin(p * Math.PI), index % 2 ? "#fffdfa" : "#ffd56b", t * 30, Math.sin(p * Math.PI)); }).join("");
    }
    if (mood === "dizzy") {
      return [0, 1, 2, 3].map((index) => { const angle = t * 3.6 + (index / 4) * TURN; return star(208 + Math.cos(angle) * 130, 40 + Math.sin(angle) * 20, 11 + Math.sin(angle) * 3, "#f7cf6d", angle * 40, 0.65 + Math.sin(angle) * 0.35); }).join("");
    }
    if (mood === "wink" && since < 1.2) {
      const p = since / 1.2;
      return star(300 + p * 90, 200 - Math.sin(p * 2.2) * 70, 16 * Math.sin(p * Math.PI) + 3, "#ffd56b", p * 300, Math.sin(p * Math.PI));
    }
    return "";
  }
}
