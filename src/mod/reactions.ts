import type { Mood } from "./drawing";

export type Reaction = [Mood, number]; // seconds

// What a tap on her head can bring.
export const HEAD_TAPS: Reaction[] = [["happy", 1.9], ["wink", 1.6], ["curious", 1.8], ["smug", 2.1]];

// What the parts away from her head bring. The shuffle of head taps leaves these faces out.
export const PART_FACES = {
  tail: [["surprised", 0.7], ["angry", 1.5]],
  hand: [["sparkle", 1.6]],
  nose: [["surprised", 0.6], ["shy", 1.6]],
  cheek: [["shy", 2.2], ["pout", 1.8]],
  cords: [["pout", 1.2]],
  feet: [["laughing", 1.4]],
  belly: [["laughing", 1.6]],
} satisfies Record<string, Reaction[]>;

// Goes through all of them in a random order, then starts over with another order.
export function shuffled<T>(all: readonly T[]) {
  let left: T[] = [];
  let last: T | undefined;
  return () => {
    if (left.length === 0) {
      left = all.map((item) => ({ item, order: Math.random() })).sort((a, b) => a.order - b.order).map(({ item }) => item);
      // The end of the list comes first, and mustn't be the one that just played.
      if (left.length > 1 && left[left.length - 1] === last) left.unshift(left.pop() as T);
    }
    last = left.pop() as T;
    return last;
  };
}

const PAUSE_MS = 600;
const STROKE = 14; // shorter moves are a hand that shakes
const DRAG = 24;

// Tells rubbing her head from a pointer that passes by or clicks.
export class Rub {
  private at = -Infinity;
  private edge = 0; // the furthest point of this stroke
  private way = 0;
  private strokes = 0;
  private from = 0;

  press(x: number) {
    this.from = x;
  }

  stop() {
    this.at = -Infinity;
  }

  // True while it's a pat.
  move(x: number, at: number, pressed: boolean) {
    if (at - this.at > PAUSE_MS) {
      this.edge = x;
      this.way = 0;
      this.strokes = 0;
    }
    this.at = at;
    const gone = x - this.edge;
    if (this.way !== 0 && Math.sign(gone) === this.way) this.edge = x;
    else if (Math.abs(gone) >= STROKE) {
      this.way = Math.sign(gone);
      this.edge = x;
      this.strokes++;
    }
    return this.strokes >= 3 || (pressed && Math.abs(x - this.from) >= DRAG);
  }
}
