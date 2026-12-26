// Keeps finished sounds in memory and gets missing ones made in the background, most urgent first.
import { DEFS, render, type Take } from './render';
import { impulse, type RoomId } from './rooms';
import type { Done, Job } from './worker';
import SoundWorker from './worker?worker&inline';

/** NOW: something is waiting for it. PART: needed by the running music or place. SOON: likely in this place. */
export const NOW = 3, PART = 2, SOON = 1;
interface Entry { buf: AudioBuffer; bytes: number; used: number }
interface Wish extends Job { prio: number; n: number }

export class Bank {
  /** Sounds the running music and place need. They are never thrown away. */
  readonly pinned = new Set<string>();
  bytes = 0;
  private have = new Map<string, Entry>();
  private queue = new Map<string, Wish>();
  private busy = new Map<string, Wish>();
  private waiting = new Map<string, ((b: AudioBuffer | null) => void)[]>();
  private bad = new Set<string>();
  private workers: { w: Worker; key: string | null; dead: boolean; proven: boolean }[] = [];
  private clock = 0;
  private slicing = false;

  constructor(private limit = 60e6, threads = (navigator.hardwareConcurrency || 2) >= 4 ? 2 : 1) {
    for (let i = 0; i < threads; i++) try {
      const w = { w: new SoundWorker(), key: null as string | null, dead: false, proven: false };
      const fail = () => { if (w.dead) return; w.dead = true; w.w.terminate(); this.giveBack(w.key); };
      w.w.onmessage = ({ data }: MessageEvent<Done>) => { w.key = null; w.proven = true; this.finish(data.key, data.take); };
      w.w.onerror = (e) => { e.preventDefault(); fail(); };
      // Some browsers let a worker be created but never run it.
      setTimeout(() => { if (!w.proven && w.key) fail(); }, 9000);
      this.workers.push(w);
    } catch { /* no workers here: slices on the main thread do the job */ }
  }

  static key = (id: string, take = 0): string => `${id}#${take}`;
  get idle(): boolean { return !this.queue.size && !this.busy.size; }

  get(id: string, take = 0): AudioBuffer | null { const e = this.have.get(Bank.key(id, take)); if (!e) return null; e.used = ++this.clock; return e.buf; }

  want(id: string, take = 0, prio = SOON, sr?: number): Promise<AudioBuffer | null> {
    const key = Bank.key(id, take), e = this.get(id, take); if (e || this.bad.has(key)) return Promise.resolve(e);
    this.ask({ key, id, take, sr, prio, n: ++this.clock });
    return new Promise((ok) => { const l = this.waiting.get(key); if (l) l.push(ok); else this.waiting.set(key, [ok]); });
  }
  /** Prepare without waiting. Stops before it would push out sounds that are still useful. */
  warm(ids: readonly string[], prio = SOON, takes = 1): void {
    for (const id of ids) for (let t = 0; t < Math.min(takes, DEFS[id]?.takes ?? 1); t++) {
      const key = Bank.key(id, t); if (this.have.has(key) || this.bad.has(key)) continue;
      this.ask({ key, id, take: t, prio, n: ++this.clock });
    }
  }
  /** Forget guesses about a place the player has left. */
  dropGuesses(): void { for (const [k, w] of this.queue) if (w.prio === SOON && !this.waiting.has(k)) this.queue.delete(k); }

  private ask(w: Wish): void {
    if (this.busy.has(w.key)) return; const q = this.queue.get(w.key);
    if (!q) this.queue.set(w.key, w); else if (w.prio > q.prio) q.prio = w.prio;
    this.pump();
  }
  private next(): Wish | null {
    let best: Wish | null = null; for (const w of this.queue.values()) if (!best || w.prio > best.prio || (w.prio === best.prio && w.n < best.n)) best = w;
    if (best && best.prio === SOON && this.bytes > this.limit * 0.85 && !this.waiting.has(best.key)) { this.dropGuesses(); return null; }
    if (best) { this.queue.delete(best.key); this.busy.set(best.key, best); } return best;
  }
  private pump(): void {
    const live = this.workers.filter((w) => !w.dead); if (!live.length) { void this.slice(); return; }
    for (const w of live) { if (w.key) continue; const j = this.next(); if (!j) return; w.key = j.key; w.w.postMessage({ key: j.key, id: j.id, take: j.take, sr: j.sr } satisfies Job); }
  }
  private giveBack(key: string | null): void { const j = key && this.busy.get(key); if (j) { this.busy.delete(j.key); this.queue.set(j.key, j); } this.pump(); }
  /** Main thread work in pieces of a few milliseconds, with room for a picture between them. */
  private async slice(): Promise<void> {
    if (this.slicing) return; this.slicing = true;
    for (let j = this.next(); j; j = this.next()) {
      let take: Take | null = null;
      try { if (j.sr) take = impulse(j.id as RoomId, j.sr); else { const g = render(j.id, j.take); let r = g.next(), t0 = performance.now(); while (!r.done) { if (performance.now() - t0 > 5) { await new Promise((ok) => setTimeout(ok, 12)); t0 = performance.now(); } r = g.next(); } take = r.value; } } catch { /* marked as missing below */ }
      this.finish(j.key, take);
    }
    this.slicing = false;
  }
  private finish(key: string, take: Take | null): void {
    this.busy.delete(key); let buf: AudioBuffer | null = null;
    if (take) { buf = new AudioBuffer({ length: take.ch[0].length, numberOfChannels: take.ch.length, sampleRate: take.sr }); take.ch.forEach((c, i) => buf!.copyToChannel(c, i)); const bytes = buf.length * take.ch.length * 4; this.have.set(key, { buf, bytes, used: ++this.clock }); this.bytes += bytes; this.trim(key); }
    else this.bad.add(key);
    for (const ok of this.waiting.get(key) ?? []) ok(buf); this.waiting.delete(key); this.pump();
  }
  private trim(keep: string): void {
    while (this.bytes > this.limit) {
      let old: [string, Entry] | null = null; for (const e of this.have) if (e[0] !== keep && !this.pinned.has(e[0].slice(0, e[0].indexOf('#'))) && (!old || e[1].used < old[1].used)) old = e;
      if (!old) return; this.have.delete(old[0]); this.bytes -= old[1].bytes;
    }
  }
}
