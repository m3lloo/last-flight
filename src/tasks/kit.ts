// Shared parts of the hands-on tasks: the rules of one task (Game), what it may use (Ctx) and the player's hands (Inp).
// Games hold logic and drawing only. They never touch the page, so they can also be played by a test script.
import type { TaskSpec } from '../engine/types';
import type { SfxId } from '../story/catalog';

/** Every canvas task is drawn in this space and scaled to the window. */
export const W = 960, H = 520;

export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
/** Frame-rate independent smoothing factor. */
export const ease = (dt: number, rate: number): number => 1 - Math.exp(-dt * rate);
export const byLevel = <T>(level: number, five: readonly [T, T, T, T, T]): T => five[clamp(Math.round(level), 1, 5) - 1];
export const shuffle = <T>(a: readonly T[], rnd: () => number): T[] => {
  const o = [...a];
  for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
  return o;
};
/** Smooth endless noise, about -1..1. */
export const wob = (t: number, seed = 0): number => (Math.sin(t * 1.7 + seed * 12.9) + Math.sin(t * 2.9 + seed * 7.1) * 0.7 + Math.sin(t * 5.3 + seed * 3.3) * 0.4) / 2.1;
export function seeded(n: number): () => number {
  let s = (n * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

export type KeyName = 'up' | 'down' | 'left' | 'right' | 'go';
const CODES: Record<string, KeyName> = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  Space: 'go', Enter: 'go', NumpadEnter: 'go',
};
export const keyOf = (code: string): KeyName | null => CODES[code] ?? null;

/** Mouse, finger and keys in one place. Positions are in task space. */
export class Inp {
  x = W / 2; y = H / 2; down = false; pressed = false; released = false; wheel = 0;
  /** A finger hides what is under it and cannot hover. */ touch = false;
  /** What the player used last, decides which hints to draw. */ mode: 'pointer' | 'keys' = 'pointer';
  private held = new Set<KeyName>(); private fresh = new Set<KeyName>();
  key(k: KeyName): boolean { return this.held.has(k); }
  hit(k: KeyName): boolean { return this.fresh.has(k); }
  /** -1, 0 or 1 */ axis(neg: KeyName, pos: KeyName): number { return (this.held.has(pos) ? 1 : 0) - (this.held.has(neg) ? 1 : 0); }
  press(k: KeyName): void { if (!this.held.has(k)) this.fresh.add(k); this.held.add(k); this.mode = 'keys'; }
  lift(k: KeyName): void { this.held.delete(k); }
  point(x: number, y: number, touch = false): void { if (Math.abs(x - this.x) + Math.abs(y - this.y) > 1.5) this.mode = 'pointer'; this.x = x; this.y = y; this.touch = touch; }
  grab(): void { this.down = true; this.pressed = true; this.mode = 'pointer'; }
  drop(): void { if (this.down) this.released = true; this.down = false; }
  get any(): boolean { return this.pressed || this.fresh.size > 0 || this.wheel !== 0; }
  endFrame(): void { this.pressed = this.released = false; this.wheel = 0; this.fresh.clear(); }
  /** Let go of everything: pause, lost focus. */
  clear(): void { this.down = this.pressed = this.released = false; this.wheel = 0; this.held.clear(); this.fresh.clear(); }
}

export interface Ctx {
  readonly task: TaskSpec; readonly level: number;
  relaxed: boolean; /** Reduced motion: no shake, no flicker. */ calm: boolean;
  /** 0 until the player acts (or 4 seconds pass), then climbs to 1. Dangers are scaled with it. */ warm: number;
  /** Seconds of play. */ t: number;
  /** Seconds left, null when there is no clock. */ left: number | null; limit: number | null;
  rnd(): number;
  sfx(id: SfxId, o?: { vol?: number; pan?: number; rate?: number }): void;
  tune(clarity: number | null): void;
  /** A physical jolt, 0..1. */ kick(power: number): void;
  /** A mistake that costs seconds. */ fine(seconds: number): void;
}
export interface Result { win: boolean; score: number; /** One or two words. */ word: string; line: string }
/** Keys shown to the player: what is on the cap, and what it does. */
export type KeyHint = readonly [caps: readonly string[], does: string];

export abstract class Game {
  done: Result | null = null;
  /** 0..1, drives the dark edges, the heartbeat and the music. */ danger = 0;
  /** Brightness of the lamp over the object. */ light = 1;
  abstract readonly how: string;
  abstract readonly keys: readonly KeyHint[];
  /** Default time in seconds when the story gives none. */ abstract readonly seconds: number;
  /** What the clock counts. 'hold' tasks are won when it reaches zero. */ readonly clock: 'limit' | 'hold' = 'limit';
  /** What mouse and touch do, shown next to the keys. */ readonly hand: string = 'Mouse or finger';
  constructor(readonly c: Ctx) {}
  abstract update(dt: number, inp: Inp): void;
  /** The time this run really has, from the story or the default. */ protected budget(fallback: number): number { return this.c.task.seconds ?? fallback; }
  /** Called after every step while the task is on screen, for tasks made of page elements. */ frame: (() => void) | null = null;
  /** Which hints to draw. Set by the shell. */ mode: Inp['mode'] = 'pointer';
  /** Time is up. */ abstract timeout(): void;
  /** Things that never move. Drawn once. */ paint?(g: CanvasRenderingContext2D): void;
  draw?(g: CanvasRenderingContext2D): void;
  /** Two sounds with the same key are kept apart. */
  private last = new Map<string, number>();
  protected every(key: string, gap: number): boolean { const l = this.last.get(key) ?? -9; if (this.c.t - l < gap) return false; this.last.set(key, this.c.t); return true; }
  protected win(score: number, word: string, line: string): void { this.done ??= { win: true, score: clamp(score, 0.3, 1), word, line }; }
  protected lose(score: number, word: string, line: string): void { this.done ??= { win: false, score: clamp(score, 0, 0.7), word, line }; }
  /** The player gives up. */
  quit(): void { this.lose(0, 'YOU STOP', 'You step back and let it go.'); }
  /** Share of the clock that is left, 0.5 without a clock. */
  protected get spare(): number { return this.c.left === null || !this.c.limit ? 0.5 : clamp(this.c.left / this.c.limit); }
}

/** Set by the running task, read by the test page. `speed` runs several steps per frame, `before` runs ahead of each. */
export const probe: { game: Game | null; inp: Inp | null; phase: string; speed: number; before: ((dt: number) => void) | null } = { game: null, inp: null, phase: '', speed: 1, before: null };
