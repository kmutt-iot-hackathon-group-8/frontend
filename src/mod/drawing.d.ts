export type Mood =
  | "waiting" | "curious" | "happy" | "wink" | "sorry" | "asleep" | "laughing" | "sparkle"
  | "surprised" | "shy" | "smug" | "pout" | "angry" | "crying" | "sleepy" | "dizzy" | "petted";
export type Point = [number, number];
export type EyeOptions = { look?: Point; tears?: boolean; lid?: number; iris?: number; shine?: boolean; slant?: number; low?: number };
export type Look = { ground: string; tilt: number; eyes: EyeOptions | (() => string); mouth: string; under?: string; extra?: string; brows: [string, string]; browWidth?: number };

export const moods: Record<Mood, Look>;
export const blends: string;
export const EYES: [Point, Point];
export const TEARS: [Point, Point];
export const LASH: string;
export const oh: string;
export const wobbly: string;
export const pouting: string;
export const bashful: string;
export const drop: string;
export const vein: string;
export const n: (value: number) => string;
export function mod(mood: Mood, options?: { hand?: "card" | "wave" | "fist"; blink?: number; ground?: boolean }): string;
export function eyes(options: EyeOptions): string;
export function eye(at: Point, side: number, options?: EyeOptions): string;
export function both(bend: number, dy?: number): string;
export function shut(at: Point, side: number, bend: number): string;
export function spiral(x: number, y: number, turn?: number): string;
export function brows(left: string, right: string, width?: number, color?: string): string;
export function bigger(mouth: string, by: number, x?: number, y?: number): string;
export function wail(): string;
export function gasp(): string;
export function welling(x: number, y: number, grow?: number): string;
