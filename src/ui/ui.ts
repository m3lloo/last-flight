// The interface's own window onto the game store.
// Components pick only the values they need, so the danger-run numbers (many per second) never re-render the page.
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { audio } from '../audio';
import type { GameState, View } from '../engine/types';
import { game as realGame, getUI, useGame, type UI } from '../game/store';
import { NAMES, VOICES, type CharId, type SfxId, type SpeakerId } from '../story/catalog';

export type { UI };
export type Game = typeof realGame;
/** The real controls, unless the test helper (?dev=1) replaced them. */
export let game: Game = realGame;

let cur: UI = getUI(), faked = false;
const subs = new Set<() => void>();
const publish = (u: UI) => { cur = u; subs.forEach((f) => f()); };
export const ui = (): UI => cur;
export const subscribeUI = (f: () => void): (() => void) => { subs.add(f); return () => { subs.delete(f); }; };
/** Pick one value. Return a primitive or a stable object, never a new object. */
export const useUI = <T,>(pick: (u: UI) => T): T => useSyncExternalStore(subscribeUI, () => pick(cur));
export function Bridge(): null { const u = useGame(); useLayoutEffect(() => { if (!faked) publish(u); }, [u]); return null; }
/** Test helper only. */
export function fakeUI(u: UI, g: Game): void { faked = true; game = g; publish(u); }

// ---------------------------------------------------------------- small helpers
export const sfx = (id: SfxId, vol = 0.5, rate?: number): void => audio.sfx(id, { vol, rate });
export const cx = (...a: (string | false | null | undefined)[]): string => a.filter(Boolean).join(' ');
export const playTime = (s: number): string => { const m = Math.max(1, Math.round(s / 60)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
export const when = (t: number): string => new Date(t).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const plural = (n: number, one: string, many = one + 's'): string => `${n} ${n === 1 ? one : many}`;
/** Chapter titles are written in capitals. In running text they read better as words. */
export const nice = (t: string): string => (t === t.toUpperCase() ? t.toLowerCase().replace(/(^|\s)(\S)/g, (_m, a: string, b: string) => a + b.toUpperCase()).replace(/ (Of|The|A|And|We) /g, (m) => m.toLowerCase()) : t);
export const isVoice = (w: SpeakerId): boolean => w in VOICES;
export const speaker = (w: SpeakerId, s: GameState | null): string => (w === 'you' ? s?.player.name ?? 'You' : w in VOICES ? VOICES[w as keyof typeof VOICES] : NAMES[w as CharId].short);

const ids = new WeakMap<object, number>(); let nextId = 0;
/** A stable React key for each new view, so every line and every choice starts fresh. */
export const viewKey = (v: View): number => { let k = ids.get(v); if (!k) ids.set(v, (k = ++nextId)); return k; };

// ---------------------------------------------------------------- hooks
export const isTyping = (e: KeyboardEvent): boolean => e.target instanceof HTMLInputElement && e.target.type === 'text';
export const onControl = (e: Event): boolean => e.target instanceof Element && !!e.target.closest('button,input,a,select');
export function useKeys(fn: (e: KeyboardEvent) => void, on = true): void {
  const ref = useRef(fn); useLayoutEffect(() => { ref.current = fn; });
  useEffect(() => { if (!on) return; const h = (e: KeyboardEvent) => { if (!e.defaultPrevented) ref.current(e); }; addEventListener('keydown', h); return () => removeEventListener('keydown', h); }, [on]);
}
export function useHidden(): boolean {
  return useSyncExternalStore((f) => { document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, () => document.hidden);
}
/** True once `ms` have passed since the component appeared. */
export function useAfter(ms: number): boolean { const [ok, set] = useState(ms <= 0); useEffect(() => { if (ms <= 0) return; const t = setTimeout(() => set(true), ms); return () => clearTimeout(t); }, [ms]); return ok; }
export function useCalm(): boolean { const rm = useUI((u) => u.settings.reduceMotion); return rm || matchMedia('(prefers-reduced-motion: reduce)').matches; }

const FOCUSABLE = 'button:not([disabled]):not([tabindex="-1"]),input:not([disabled]),[tabindex="0"]';
export const focusables = (el: HTMLElement | null): HTMLElement[] => (el ? [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => x.offsetParent !== null || getComputedStyle(x).position === 'fixed') : []);
/** Up and down arrows walk through the controls of a list. `trap` also keeps Tab inside. */
export function useListNav(ref: React.RefObject<HTMLElement | null>, o: { trap?: boolean; first?: string; on?: boolean } = {}): void {
  const { trap = false, first, on = true } = o;
  useEffect(() => {
    if (!trap || !on) return;
    const before = document.activeElement as HTMLElement | null, el = ref.current;
    (el?.querySelector<HTMLElement>(first ?? '[data-first]') ?? focusables(el)[0])?.focus({ preventScroll: true });
    return () => { if (before?.isConnected) before.focus({ preventScroll: true }); };
  }, [trap, first, on, ref]);
  useKeys((e) => {
    const el = ref.current; if (!el || isTyping(e) && e.key !== 'Tab') return;
    const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : trap && e.key === 'Tab' ? (e.shiftKey ? -1 : 1) : 0;
    if (!step || (e.key !== 'Tab' && document.activeElement?.hasAttribute('data-scroll'))) return;
    const all = focusables(el), at = all.indexOf(document.activeElement as HTMLElement);
    if (!all.length) return;
    e.preventDefault();
    all[at < 0 ? (step > 0 ? 0 : all.length - 1) : (at + step + all.length) % all.length].focus();
    sfx('ui_move', 0.25);
  }, on);
}
